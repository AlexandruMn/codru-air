// Rute publice: aeroporturi, căutare zboruri, detaliile unui zbor, contact
import { Router } from 'express';
import { pool } from '../db.js';
import { IATA_RE, DATE_RE, EMAIL_RE, NAME_RE, str, badRequest, BUSINESS_FACTOR } from '../validate.js';

const router = Router();

const FLIGHT_COLUMNS = `
  f.id, f.flight_number, f.origin, f.destination, f.departure_time, f.arrival_time,
  f.aircraft, f.rows_count, f.business_rows, f.base_price, f.status,
  o.city AS origin_city, d.city AS destination_city,
  f.rows_count * 6 - (SELECT COUNT(*) FROM passengers p
                      WHERE p.flight_id = f.id AND p.seat_released = 0) AS seats_left`;

export const FLIGHT_SELECT = `SELECT ${FLIGHT_COLUMNS}
  FROM flights f
  JOIN airports o ON o.code = f.origin
  JOIN airports d ON d.code = f.destination`;

router.get('/airports', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM airports ORDER BY code = "RMO" DESC, city');
  res.json(rows);
});

// Destinațiile cu cel mai mic preț din următoarele 30 de zile
router.get('/deals', async (_req, res) => {
  const [rows] = await pool.query(`
    SELECT a.code, a.city, a.country, a.description, a.image, MIN(f.base_price) AS price_from
    FROM flights f JOIN airports a ON a.code = f.destination
    WHERE f.origin = 'RMO' AND f.status <> 'cancelled'
      AND f.departure_time BETWEEN NOW() AND NOW() + INTERVAL 30 DAY
    GROUP BY a.code ORDER BY price_from`);
  res.json(rows);
});

// GET /api/flights?from=RMO&to=FCO&date=2026-12-20&passengers=2
// Întoarce zborurile din ziua cerută și, ca alternativă, cele din ±3 zile
router.get('/flights', async (req, res) => {
  const from = str(req.query.from).toUpperCase();
  const to = str(req.query.to).toUpperCase();
  const date = str(req.query.date);
  const passengers = Number(req.query.passengers || 1);

  const errors = {};
  if (!IATA_RE.test(from)) errors.from = 'Alege aeroportul de plecare.';
  if (!IATA_RE.test(to)) errors.to = 'Alege destinația.';
  if (from && from === to) errors.to = 'Destinația trebuie să difere de plecare.';
  if (!DATE_RE.test(date) || Number.isNaN(Date.parse(date))) errors.date = 'Alege data zborului.';
  if (!Number.isInteger(passengers) || passengers < 1 || passengers > 6)
    errors.passengers = 'Între 1 și 6 pasageri.';
  if (Object.keys(errors).length) return badRequest(res, errors);

  const [rows] = await pool.execute(
    `${FLIGHT_SELECT}
     WHERE f.origin = ? AND f.destination = ?
       AND f.departure_time >= NOW()
       AND DATE(f.departure_time) BETWEEN DATE_SUB(?, INTERVAL 3 DAY) AND DATE_ADD(?, INTERVAL 3 DAY)
     ORDER BY f.departure_time`,
    [from, to, date, date],
  );
  const usable = rows.map((f) => ({
    ...f,
    available: f.status !== 'cancelled' && f.seats_left >= passengers,
    business_price: Math.round(f.base_price * BUSINESS_FACTOR * 100) / 100,
  }));
  res.json({
    exact: usable.filter((f) => f.departure_time.startsWith(date)),
    nearby: usable.filter((f) => !f.departure_time.startsWith(date)),
  });
});

// Detaliile unui zbor, cu locurile deja ocupate (pentru harta locurilor)
router.get('/flights/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(404).json({ error: 'Zbor inexistent.' });
  const [rows] = await pool.execute(`${FLIGHT_SELECT} WHERE f.id = ?`, [id]);
  if (!rows[0]) return res.status(404).json({ error: 'Zbor inexistent.' });
  const [taken] = await pool.execute(
    'SELECT seat FROM passengers WHERE flight_id = ? AND seat_released = 0', [id]);
  res.json({
    ...rows[0],
    business_price: Math.round(rows[0].base_price * BUSINESS_FACTOR * 100) / 100,
    taken_seats: taken.map((t) => t.seat),
  });
});

router.post('/contact', async (req, res) => {
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const subject = str(req.body.subject);
  const message = str(req.body.message);
  const errors = {};
  if (!NAME_RE.test(name)) errors.name = 'Introdu numele.';
  if (!EMAIL_RE.test(email)) errors.email = 'Adresa de e-mail nu este validă.';
  if (subject.length < 3 || subject.length > 150) errors.subject = 'Subiectul are între 3 și 150 de caractere.';
  if (message.length < 10 || message.length > 2000) errors.message = 'Mesajul are între 10 și 2000 de caractere.';
  if (Object.keys(errors).length) return badRequest(res, errors);
  await pool.execute('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
    [name, email, subject, message]);
  res.status(201).json({ ok: true });
});

export default router;
