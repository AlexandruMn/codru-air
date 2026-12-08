// Autentificare cu JWT: semnarea tokenului și middleware-uri de acces
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'codru-air-dev-secret-schimba-in-productie';

export function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, name: user.full_name }, SECRET, { expiresIn: '8h' });
}

// Cere un token valid în antetul Authorization: Bearer <token>
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Trebuie să fii autentificat.' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Sesiunea a expirat. Autentifică-te din nou.' });
  }
}

// Doar pentru administratori (se folosește după requireAuth)
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Acces permis doar administratorilor.' });
  next();
}
