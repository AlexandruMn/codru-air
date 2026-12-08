# Codru Air: aplicație web pentru o companie aeriană

[English](README.md) | **Română**

Lucru individual, Tehnologii Web Avansate, varianta 9.
Autor: Mancos Alexandru, grupa INFA 241.

Codru Air este o companie aeriană fictivă cu baza la Aeroportul Internațional Chișinău (RMO).
Aplicația permite căutarea zborurilor, rezervarea cu alegerea locului pe harta avionului,
gestionarea rezervărilor din contul personal, check-in online cu carte de îmbarcare și
administrarea zborurilor.

## Tehnologii

- **Frontend:** HTML, CSS, JavaScript, React 19, React Router 7, Vite 8
- **Backend:** Node.js 24, Express 5, JSON Web Token, bcryptjs
- **Baza de date:** MySQL / MariaDB (driver `mysql2`)

## Structura

```
CodruAir/
├── server/                 API REST (Express)
│   ├── db/schema.sql       tabelele bazei de date
│   ├── db/init.js          creează baza și o umple cu date demo
│   ├── db/verificare.sql   interogări de verificare
│   ├── src/index.js        pornirea serverului
│   ├── src/db.js           conexiunea la MySQL (pool)
│   ├── src/auth.js         JWT, requireAuth, requireAdmin
│   ├── src/validate.js     reguli de validare comune
│   ├── src/routes/         auth, public, bookings, admin
│   └── test-api.sh         teste rapide cu curl
├── client/                 aplicația React
│   ├── src/main.jsx        rutele aplicației
│   ├── src/api.js          apeluri fetch și formatare
│   ├── src/AuthContext.jsx starea utilizatorului
│   ├── src/components/     antet, subsol, formular de căutare, carduri
│   ├── src/pages/          câte un fișier pentru fiecare pagină
│   └── src/styles.css      stilurile
└── docs/                   raportul și capturile de ecran
```

## Pornire

Este nevoie de Node.js 20+ și de un server MySQL sau MariaDB.

1. Creează un utilizator MySQL (o singură dată):

   ```sql
   CREATE USER 'twa'@'localhost' IDENTIFIED BY 'twa123';
   GRANT ALL PRIVILEGES ON codru_air.* TO 'twa'@'localhost';
   ```

   Alte date de conectare se pot da prin variabilele `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`.

2. Instalează pachetele și creează baza de date cu date demo:

   ```bash
   cd server && npm install && npm run db:init
   cd ../client && npm install && npm run build
   ```

3. Pornește serverul:

   ```bash
   cd ../server && npm start
   ```

   Aplicația este la http://localhost:4000 (serverul livrează și API-ul, și fișierele React din `client/dist`).

Pentru dezvoltare se pot porni separat `npm run dev` în `server/` și `npm run dev` în `client/`
(Vite pe portul 5173 trimite cererile `/api` către serverul de pe portul 4000).

## Conturi demo

| Rol           | E-mail                  | Parolă    |
|---------------|-------------------------|-----------|
| Administrator | admin@codruair.md       | admin123  |
| Client        | ion.popescu@example.com | client123 |

## Reguli principale

- zborurile pleacă din Chișinău sau se întorc la Chișinău (9 destinații);
- Airbus A320 cu 30 de rânduri × 6 locuri; rândurile 1-3 sunt Business (preț × 2,5);
- rezervările se închid cu 2 ore înainte de plecare;
- anularea este permisă cu cel mult 24 de ore înainte de plecare;
- check-in-ul online este deschis între 48 de ore și 1 oră înainte de plecare;
- un loc nu poate fi vândut de două ori (tranzacție cu `SELECT ... FOR UPDATE` și index unic în MySQL);
- un zbor cu rezervări confirmate nu se poate șterge, doar anula.

## Fotografii

Fotografiile destinațiilor (`client/public/img/dest/`) și fundalul paginii principale (`client/public/img/hero.jpg`,
Codrii Tigheci) sunt preluate de pe Wikimedia Commons, cu licențe CC BY / CC BY-SA. Autorii și licențele sunt
în `client/src/imageCredits.js` și se afișează în pagina „Despre noi”.
