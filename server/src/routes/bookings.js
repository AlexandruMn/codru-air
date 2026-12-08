// /api/bookings - rezervare, rezervările mele, anulare, check-in online
import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { requireAuth } from '../auth.js';
import { FLIGHT_SELECT } from './public.js';
import { NAME_RE, PASSPORT_RE, SEAT_RE, str, badRequest, seatPrice } from '../validate.js';

const router = Router();

// PNR de 6 caractere, fără litere ușor de confundat (O/0, I/1)
const PNR_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newPnr = () => Array.from(crypto.randomBytes(6), (b) => PNR_CHARS[b % PNR_CHARS.length]).join('');

// Check-in-ul este deschis între 48 h și 1 h înainte de plecare
const CHECKIN_OPEN_H = 48;
const CHECKIN_CLOSE_H = 1;

// Pentru căutarea publică (PNR + nume) nu expunem numărul complet de pașaport
function publicView(booking) {
  const { user_id: _u, ...rest } = booking;
  return {
    ...rest,
    passengers: rest.passengers.map((p) => ({ ...p, passport: `***${p.passport.slice(-3)}` })),
  };
}

async function loadBooking(where, params) {
  const [rows] = await pool.execute(
    `SELECT b.id, b.pnr, b.user_id, b.total_price, b.status, b.created_at, b.flight_id
     FROM bookings b ${where}`, params);
  if (!rows.length) return [];
  const ids = rows.map((b) => b.id);
  const [pax] = await pool.query(
    `SELECT id, booking_id, first_name, last_name, passport, seat, cabin, price, checked_in
     FROM passengers WHERE booking_id IN (?) ORDER BY id`, [ids]);
  const flightIds = [...new Set(rows.map((b) => b.flight_id))];
  const [flights] = await pool.query(`${FLIGHT_SELECT} WHERE f.id IN (?)`, [flightIds]);
  return rows.map((b) => {
    const flight = flights.find((f) => f.id === b.flight_id);
    const hours = (new Date(flight.departure_time.replace(' ', 'T')) - Date.now()) / 3600000;
    return {
      ...b,
      flight,
      passengers: pax.filter((p) => p.booking_id === b.id),
      can_cancel: b.status === 'confirmed' && hours > 24,
      checkin_open: b.status === 'confirmed' && flight.status !== 'cancelled'
        && hours <= CHECKIN_OPEN_H && hours >= CHECKIN_CLOSE_H,
    };
  });
}

// POST /api/bookings  { flightId, passengers: [{firstName, lastName, passport, seat}] }
router.post('/', requireAuth, async (req, res) => {
  const flightId = Number(req.body.flightId);
  const list = Array.isArray(req.body.passengers) ? req.body.passengers : [];

  if (!Number.isInteger(flightId)) return badRequest(res, { flightId: 'Zbor invalid.' });
  if (list.length < 1 || list.length > 6) return badRequest(res, { passengers: 'Între 1 și 6 pasageri.' });

  const errors = {};
  const passengers = list.map((p, i) => {
    const clean = {
      firstName: str(p?.firstName),
      lastName: str(p?.lastName),
      passport: str(p?.passport).toUpperCase().replace(/\s/g, ''),
      seat: str(p?.seat).toUpperCase(),
    };
    if (!NAME_RE.test(clean.firstName)) errors[`p${i}.firstName`] = 'Prenume invalid.';
    if (!NAME_RE.test(clean.lastName)) errors[`p${i}.lastName`] = 'Nume invalid.';
    if (!PASSPORT_RE.test(clean.passport)) errors[`p${i}.passport`] = 'Pașaport: 6-12 litere mari și cifre.';
    if (!SEAT_RE.test(clean.seat)) errors[`p${i}.seat`] = 'Alege un loc.';
    return clean;
  });
  const seats = passengers.map((p) => p.seat);
  if (new Set(seats).size !== seats.length) errors.seats = 'Fiecare pasager trebuie să aibă alt loc.';
  if (Object.keys(errors).length) return badRequest(res, errors);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // blocăm rândul zborului pe durata tranzacției, ca două rezervări simultane să nu se suprapună
    const [frows] = await conn.execute('SELECT * FROM flights WHERE id = ? FOR UPDATE', [flightId]);
    const flight = frows[0];
    if (!flight) { await conn.rollback(); return res.status(404).json({ error: 'Zbor inexistent.' }); }
    if (flight.status === 'cancelled') { await conn.rollback(); return res.status(409).json({ error: 'Zborul a fost anulat.' }); }
    if (new Date(flight.departure_time.replace(' ', 'T')) <= new Date(Date.now() + 2 * 3600000)) {
      await conn.rollback();
      return res.status(409).json({ error: 'Rezervările se închid cu 2 ore înainte de plecare.' });
    }
    for (const s of seats) {
      if (Number(SEAT_RE.exec(s)[1]) > flight.rows_count) {
        await conn.rollback();
        return badRequest(res, { seats: `Locul ${s} nu există în acest avion.` });
      }
    }
    const [taken] = await conn.query(
      'SELECT seat FROM passengers WHERE flight_id = ? AND seat_released = 0 AND seat IN (?)', [flightId, seats]);
    if (taken.length) {
      await conn.rollback();
      return res.status(409).json({ error: `Locul ${taken.map((t) => t.seat).join(', ')} a fost deja ocupat. Alege alt loc.` });
    }

    const priced = passengers.map((p) => ({ ...p, ...seatPrice(flight, p.seat) }));
    const total = Math.round(priced.reduce((s, p) => s + p.price, 0) * 100) / 100;

    let pnr; let bookingId;
    for (let attempt = 0; attempt < 5 && !bookingId; attempt++) {
      pnr = newPnr();
      try {
        const [r] = await conn.execute(
          'INSERT INTO bookings (pnr, user_id, flight_id, total_price) VALUES (?, ?, ?, ?)',
          [pnr, req.user.id, flightId, total]);
        bookingId = r.insertId;
      } catch (e) { if (e.code !== 'ER_DUP_ENTRY') throw e; }
    }
    for (const p of priced) {
      await conn.execute(
        `INSERT INTO passengers (booking_id, flight_id, first_name, last_name, passport, seat, cabin, price)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [bookingId, flightId, p.firstName, p.lastName, p.passport, p.seat, p.cabin, p.price]);
    }
    await conn.commit();
    const [booking] = await loadBooking('WHERE b.id = ?', [bookingId]);
    res.status(201).json(booking);
  } catch (e) {
    await conn.rollback();
    // indexul unic (flight_id, active_seat) prinde și cazul rar de concurență
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Unul dintre locuri tocmai a fost ocupat. Alege alt loc.' });
    throw e;
  } finally {
    conn.release();
  }
});

router.get('/my', requireAuth, async (req, res) => {
  const list = await loadBooking('WHERE b.user_id = ? ORDER BY b.created_at DESC', [req.user.id]);
  res.json(list);
});

// Anularea unei rezervări proprii, cu cel puțin 24 h înainte de plecare
router.post('/:pnr/cancel', requireAuth, async (req, res) => {
  const [booking] = await loadBooking('WHERE b.pnr = ?', [str(req.params.pnr).toUpperCase()]);
  if (!booking || (booking.user_id !== req.user.id && req.user.role !== 'admin'))
    return res.status(404).json({ error: 'Rezervare inexistentă.' });
  if (!booking.can_cancel)
    return res.status(409).json({ error: 'Rezervarea nu mai poate fi anulată (mai puțin de 24 h până la plecare sau deja anulată).' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [booking.id]);
    await conn.execute('UPDATE passengers SET seat_released = 1, checked_in = 0 WHERE booking_id = ?', [booking.id]);
    await conn.commit();
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
  const [updated] = await loadBooking('WHERE b.id = ?', [booking.id]);
  res.json(updated);
});

// Căutarea unei rezervări după PNR + numele unui pasager (pentru check-in, fără cont)
router.get('/lookup', async (req, res) => {
  const pnr = str(req.query.pnr).toUpperCase();
  const lastName = str(req.query.lastName).toLowerCase();
  const [booking] = await loadBooking('WHERE b.pnr = ?', [pnr]);
  if (!booking || !booking.passengers.some((p) => p.last_name.toLowerCase() === lastName))
    return res.status(404).json({ error: 'Nu am găsit nicio rezervare cu acest cod și nume.' });
  res.json(publicView(booking));
});

// POST /api/bookings/checkin { pnr, lastName }
router.post('/checkin', async (req, res) => {
  const pnr = str(req.body.pnr).toUpperCase();
  const lastName = str(req.body.lastName).toLowerCase();
  const [booking] = await loadBooking('WHERE b.pnr = ?', [pnr]);
  if (!booking || !booking.passengers.some((p) => p.last_name.toLowerCase() === lastName))
    return res.status(404).json({ error: 'Nu am găsit nicio rezervare cu acest cod și nume.' });
  if (!booking.checkin_open)
    return res.status(409).json({ error: `Check-in-ul online este deschis între ${CHECKIN_OPEN_H} h și ${CHECKIN_CLOSE_H} h înainte de plecare, doar pentru rezervările confirmate.` });
  await pool.execute('UPDATE passengers SET checked_in = 1 WHERE booking_id = ?', [booking.id]);
  const [updated] = await loadBooking('WHERE b.id = ?', [booking.id]);
  res.json(publicView(updated));
});

export default router;
