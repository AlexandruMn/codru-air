// Creează baza de date codru_air și o populează cu date demonstrative.
// Rulare: npm run db:init
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { config } from '../src/db.js';

const dir = path.dirname(fileURLToPath(import.meta.url));

const airports = [
  ['RMO', 'Chișinău', 'Republica Moldova', 'Aeroportul Internațional Chișinău',
    'Baza Codru Air. Capitala Moldovei, cu parcuri, vinării celebre și Codrii la o oră de oraș.', 'chisinau'],
  ['IST', 'Istanbul', 'Turcia', 'Aeroportul Istanbul',
    'Orașul de pe două continente: Hagia Sophia, Bosforul și bazarurile istorice.', 'istanbul'],
  ['FCO', 'Roma', 'Italia', 'Aeroportul Fiumicino',
    'Colosseumul, Vaticanul și cea mai bună pizza, la mai puțin de două ore de zbor.', 'roma'],
  ['LTN', 'Londra', 'Regatul Unit', 'Aeroportul Luton',
    'Muzee gratuite, Tamisa și cartiere pentru orice gust.', 'londra'],
  ['MUC', 'München', 'Germania', 'Aeroportul München',
    'Poarta spre Alpi, cu centru vechi bavarez și Oktoberfest.', 'munchen'],
  ['VIE', 'Viena', 'Austria', 'Aeroportul Viena-Schwechat',
    'Palate imperiale, cafenele vieneze și concerte de muzică clasică.', 'viena'],
  ['BCN', 'Barcelona', 'Spania', 'Aeroportul El Prat',
    'Gaudí, plaje urbane și tapas până noaptea târziu.', 'barcelona'],
  ['CDG', 'Paris', 'Franța', 'Aeroportul Charles de Gaulle',
    'Turnul Eiffel, Luvrul și plimbări pe malul Senei.', 'paris'],
  ['ATH', 'Atena', 'Grecia', 'Aeroportul Atena Eleftherios Venizelos',
    'Acropola și ușa spre insulele grecești.', 'atena'],
  ['OTP', 'București', 'România', 'Aeroportul Henri Coandă',
    'Cel mai apropiat zbor din rețea, ideal pentru o escapadă de weekend.', 'bucuresti'],
];

// rută: [destinație, număr zbor dus, număr zbor întors, durată minute, preț de bază, ora plecării din RMO]
const routes = [
  ['IST', 'CR101', 'CR102', 110, 89, '06:40'],
  ['FCO', 'CR201', 'CR202', 150, 119, '08:15'],
  ['LTN', 'CR301', 'CR302', 220, 139, '07:05'],
  ['MUC', 'CR401', 'CR402', 145, 109, '10:30'],
  ['VIE', 'CR501', 'CR502', 115, 99, '13:20'],
  ['BCN', 'CR601', 'CR602', 210, 149, '09:45'],
  ['CDG', 'CR701', 'CR702', 205, 129, '11:50'],
  ['ATH', 'CR801', 'CR802', 115, 95, '15:10'],
  ['OTP', 'CR901', 'CR902', 60, 49, '17:30'],
];

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

async function main() {
  const conn = await mysql.createConnection({
    host: config.host, port: config.port, user: config.user, password: config.password,
    multipleStatements: true,
  });
  const schema = fs.readFileSync(path.join(dir, 'schema.sql'), 'utf8');
  await conn.query(schema);
  console.log('Schema creată.');

  await conn.query('INSERT INTO airports (code, city, country, name, description, image) VALUES ?', [airports]);

  // zboruri pentru următoarele 60 de zile: dus din Chișinău și întors în aceeași zi
  const flights = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let day = 0; day < 60; day++) {
    routes.forEach(([dest, out, back, minutes, price, time], i) => {
      // nu toate rutele zboară zilnic: rutele cu index par zboară în fiecare zi, celelalte o zi da, una nu
      if (i % 2 === 1 && day % 2 === 1) return;
      const [h, m] = time.split(':').map(Number);
      const dep = new Date(today); dep.setDate(dep.getDate() + day); dep.setHours(h, m);
      const arr = new Date(dep.getTime() + minutes * 60000);
      const dep2 = new Date(arr.getTime() + 60 * 60000);
      const arr2 = new Date(dep2.getTime() + minutes * 60000);
      // prețul crește ușor spre weekend
      const wd = dep.getDay();
      const factor = wd === 5 || wd === 0 ? 1.25 : 1;
      const p = Math.round(price * factor);
      flights.push([out, 'RMO', dest, fmt(dep), fmt(arr), p]);
      flights.push([back, dest, 'RMO', fmt(dep2), fmt(arr2), p]);
    });
  }
  await conn.query(
    `USE ${config.database}; INSERT INTO flights (flight_number, origin, destination, departure_time, arrival_time, base_price) VALUES ?`,
    [flights],
  );
  console.log(`${flights.length} zboruri generate.`);

  const admin = await bcrypt.hash('admin123', 10);
  const client = await bcrypt.hash('client123', 10);
  await conn.query(
    'INSERT INTO users (full_name, email, phone, password_hash, role) VALUES ?',
    [[
      ['Administrator Codru Air', 'admin@codruair.md', '+37322000000', admin, 'admin'],
      ['Ion Popescu', 'ion.popescu@example.com', '+37369123456', client, 'client'],
    ]],
  );
  console.log('Utilizatori: admin@codruair.md / admin123, ion.popescu@example.com / client123');
  await conn.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
