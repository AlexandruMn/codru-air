// /api/auth - înregistrare, autentificare, profil
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { signToken, requireAuth } from '../auth.js';
import { EMAIL_RE, PHONE_RE, NAME_RE, str, badRequest } from '../validate.js';

const router = Router();

const publicUser = (u) => ({ id: u.id, fullName: u.full_name, email: u.email, phone: u.phone, role: u.role });

router.post('/register', async (req, res) => {
  const fullName = str(req.body.fullName);
  const email = str(req.body.email).toLowerCase();
  const phone = str(req.body.phone);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const errors = {};
  if (!NAME_RE.test(fullName)) errors.fullName = 'Introdu numele complet (doar litere).';
  if (!EMAIL_RE.test(email)) errors.email = 'Adresa de e-mail nu este validă.';
  if (phone && !PHONE_RE.test(phone)) errors.phone = 'Telefon invalid (ex. +37369123456).';
  if (password.length < 8 || !/[0-9]/.test(password) || !/[A-Za-z]/.test(password))
    errors.password = 'Parola trebuie să aibă minim 8 caractere, cu litere și cifre.';
  if (Object.keys(errors).length) return badRequest(res, errors);

  const hash = await bcrypt.hash(password, 10);
  try {
    const [r] = await pool.execute(
      'INSERT INTO users (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)',
      [fullName, email, phone || null, hash],
    );
    const user = { id: r.insertId, full_name: fullName, email, phone, role: 'client' };
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return badRequest(res, { email: 'Există deja un cont cu acest e-mail.' });
    throw e;
  }
});

router.post('/login', async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  // același mesaj pentru e-mail inexistent și parolă greșită
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    return res.status(401).json({ error: 'E-mail sau parolă incorectă.' });
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Utilizator inexistent.' });
  res.json({ user: publicUser(rows[0]) });
});

export default router;
