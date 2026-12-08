// /api/admin - gestionarea zborurilor, rezervărilor și mesajelor (doar administratori)
import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import { FLIGHT_SELECT } from './public.js';
import { IATA_RE, DATE_RE, str, badRequest } from '../validate.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const DATETIME_RE = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/;
const FLIGHT_NO_RE = /^CR\d{3,4}$/;
const STATUSES = ['scheduled', 'delayed', 'cancelled'];

router.get('/stats', async (_req, res) => {
  const [[s]] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM flights WHERE departure_time >= NOW()) AS upcoming_flights,
      (SELECT COUNT(*) FROM bookings WHERE status = 'confirmed') AS confirmed_bookings,
      (SELECT COUNT(*) FROM passengers WHERE seat_released = 0) AS passengers,
      (SELECT COALESCE(SUM(total_price), 0) FROM bookings WHERE status = 'confirmed') AS revenue,
      (SELECT COUNT(*) FROM users WHERE role = 'client') AS clients,
      (SELECT COUNT(*) FROM contact_messages) AS messages`);
  res.json(s);
});

// GET /api/admin/flights?date=2026-12-20&route=RMO-FCO
router.get('/flights', async (req, res) => {
  const date = str(req.query.date);
  const route = str(req.query.route).toUpperCase();
  const where = ['1=1'];
  const params = [];
  if (DATE_RE.test(date)) { where.push('DATE(f.departure_time) = ?'); params.push(date); } else {
    where.push('f.departure_time >= CURDATE()');
  }
  if (/^[A-Z]{3}-[A-Z]{3}$/.test(route)) {
    const [o, d] = route.split('-');
    where.push('f.origin = ? AND f.destination = ?'); params.push(o, d);
  }
  const [rows] = await pool.execute(
    `${FLIGHT_SELECT} WHERE ${where.join(' AND ')} ORDER BY f.departure_time LIMIT 100`, params);
  res.json(rows);
});

function readFlight(body) {
  const f = {
    flight_number: str(body.flight_number).toUpperCase(),
    origin: str(body.origin).toUpperCase(),
    destination: str(body.destination).toUpperCase(),
    departure_time: str(body.departure_time).replace('T', ' '),
    arrival_time: str(body.arrival_time).replace('T', ' '),
    base_price: Number(body.base_price),
    status: str(body.status) || 'scheduled',
  };
  const errors = {};
  if (!FLIGHT_NO_RE.test(f.flight_number)) errors.flight_number = 'Format: CR urmat de 3-4 cifre (ex. CR105).';
  if (!IATA_RE.test(f.origin)) errors.origin = 'Aeroport invalid.';
  if (!IATA_RE.test(f.destination)) errors.destination = 'Aeroport invalid.';
  if (f.origin === f.destination) errors.destination = 'Destinația trebuie să difere de plecare.';
  if (!DATETIME_RE.test(f.departure_time)) errors.departure_time = 'Data și ora plecării.';
  if (!DATETIME_RE.test(f.arrival_time)) errors.arrival_time = 'Data și ora sosirii.';
  else if (f.arrival_time <= f.departure_time) errors.arrival_time = 'Sosirea trebuie să fie după plecare.';
  if (!(f.base_price >= 10 && f.base_price <= 5000)) errors.base_price = 'Preț între 10 și 5000 EUR.';
  if (!STATUSES.includes(f.status)) errors.status = 'Status invalid.';
  return { f, errors };
}

function sqlError(res, e) {
  if (e.code === 'ER_DUP_ENTRY') return badRequest(res, { flight_number: 'Există deja acest zbor la aceeași oră.' });
  if (e.code === 'ER_NO_REFERENCED_ROW_2') return badRequest(res, { origin: 'Aeroportul nu există.' });
  throw e;
}

router.post('/flights', async (req, res) => {
  const { f, errors } = readFlight(req.body);
  if (Object.keys(errors).length) return badRequest(res, errors);
  try {
    const [r] = await pool.execute(
      `INSERT INTO flights (flight_number, origin, destination, departure_time, arrival_time, base_price, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [f.flight_number, f.origin, f.destination, f.departure_time, f.arrival_time, f.base_price, f.status]);
    const [rows] = await pool.execute(`${FLIGHT_SELECT} WHERE f.id = ?`, [r.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) { sqlError(res, e); }
});

router.put('/flights/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { f, errors } = readFlight(req.body);
  if (Object.keys(errors).length) return badRequest(res, errors);
  try {
    const [r] = await pool.execute(
      `UPDATE flights SET flight_number = ?, origin = ?, destination = ?, departure_time = ?,
         arrival_time = ?, base_price = ?, status = ? WHERE id = ?`,
      [f.flight_number, f.origin, f.destination, f.departure_time, f.arrival_time, f.base_price, f.status, id]);
    if (!r.affectedRows) return res.status(404).json({ error: 'Zbor inexistent.' });
    const [rows] = await pool.execute(`${FLIGHT_SELECT} WHERE f.id = ?`, [id]);
    res.json(rows[0]);
  } catch (e) { sqlError(res, e); }
});

// Un zbor cu rezervări confirmate nu se șterge: se anulează (status = cancelled)
router.delete('/flights/:id', async (req, res) => {
  const id = Number(req.params.id);
  const [[b]] = await pool.execute(
    "SELECT COUNT(*) AS n FROM bookings WHERE flight_id = ? AND status = 'confirmed'", [id]);
  if (b.n > 0)
    return res.status(409).json({ error: `Zborul are ${b.n} rezervări confirmate. Schimbă statusul în „Anulat” în loc să-l ștergi.` });
  const [r] = await pool.execute('DELETE FROM flights WHERE id = ?', [id]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Zbor inexistent.' });
  res.status(204).end();
});

router.get('/bookings', async (_req, res) => {
  const [rows] = await pool.query(`
    SELECT b.pnr, b.status, b.total_price, b.created_at,
           u.full_name, u.email,
           f.flight_number, f.origin, f.destination, f.departure_time,
           (SELECT COUNT(*) FROM passengers p WHERE p.booking_id = b.id) AS passengers
    FROM bookings b
    JOIN users u ON u.id = b.user_id
    JOIN flights f ON f.id = b.flight_id
    ORDER BY b.created_at DESC LIMIT 200`);
  res.json(rows);
});

router.get('/messages', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200');
  res.json(rows);
});

export default router;
