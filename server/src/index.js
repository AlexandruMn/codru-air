// Codru Air - serverul API (Node.js + Express + MySQL)
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(express.json({ limit: '100kb' }));

// Express 5 trimite automat la handlerul de erori excepțiile din funcțiile async
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta API nu există.' }));

// În producție, serverul livrează și aplicația React compilată (client/dist)
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON invalid.' });
  console.error(err);
  res.status(500).json({ error: 'Eroare internă a serverului.' });
});

app.listen(PORT, () => console.log(`Codru Air API pornit pe http://localhost:${PORT}`));
