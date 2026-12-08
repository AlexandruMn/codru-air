# Codru Air: a web application for an airline

**English** | [Română](README.ro.md)

Individual project for the Advanced Web Technologies course (Tehnologii Web Avansate), topic 9,
Academy of Economic Studies of Moldova (ASEM).
Author: Mancos Alexandru, group INFA 241.

Codru Air is a fictional airline based at Chișinău International Airport (RMO). The app lets you search
for flights, book them while picking seats on the aircraft seat map, manage bookings from your account,
check in online and get a boarding pass, and manage flights from an admin panel.
The interface is in Romanian.

## Tech stack

- **Frontend:** HTML, CSS, JavaScript, React 19, React Router 7, Vite 8
- **Backend:** Node.js 24, Express 5, JSON Web Token, bcryptjs
- **Database:** MySQL / MariaDB (`mysql2` driver)

## Features

- Flight search by origin, destination, date and number of passengers, with flights from nearby days (±3 days)
- Booking for 1-6 passengers with seat selection on an Airbus A320 seat map (Business and Economy)
- User accounts: sign up, log in with JWT, "My bookings" page, booking cancellation
- Online check-in with booking code (PNR) and last name, with a boarding pass
- Admin panel: statistics, create / edit / delete flights, all bookings, contact messages
- Content pages: home with deals, destinations, about, contact form, 404 page
- Responsive layout for phones

## Project structure

```
CodruAir/
├── server/                 REST API (Express)
│   ├── db/schema.sql       database tables
│   ├── db/init.js          creates the database and fills it with demo data
│   ├── db/verificare.sql   queries for checking the data
│   ├── src/index.js        server entry point
│   ├── src/db.js           MySQL connection pool
│   ├── src/auth.js         JWT, requireAuth, requireAdmin
│   ├── src/validate.js     shared validation rules
│   ├── src/routes/         auth, public, bookings, admin
│   └── test-api.sh         quick API tests with curl
├── client/                 React application
│   ├── src/main.jsx        routes
│   ├── src/api.js          fetch calls and formatting
│   ├── src/AuthContext.jsx logged-in user state
│   ├── src/components/     header, footer, search form, cards, icons
│   ├── src/pages/          one file per page
│   └── src/styles.css      styles
└── docs/                   report (Romanian) and screenshots
```

## Getting started

You need Node.js 20+ and a MySQL or MariaDB server.

1. Create a MySQL user (once):

   ```sql
   CREATE USER 'twa'@'localhost' IDENTIFIED BY 'twa123';
   GRANT ALL PRIVILEGES ON codru_air.* TO 'twa'@'localhost';
   ```

   Other connection settings can be passed with the `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS` and `DB_NAME`
   environment variables, and the token secret with `JWT_SECRET`.

2. Install the packages and create the database with demo data:

   ```bash
   cd server && npm install && npm run db:init
   cd ../client && npm install && npm run build
   ```

3. Start the server:

   ```bash
   cd ../server && npm start
   ```

   Open http://localhost:4000 (the server serves both the API and the React build from `client/dist`).

For development you can run `npm run dev` in `server/` and `npm run dev` in `client/` separately
(Vite on port 5173 forwards `/api` requests to the server on port 4000).

Demo flights are generated for the next 60 days from the moment you run `npm run db:init`.

## Demo accounts

| Role  | Email                   | Password  |
|-------|-------------------------|-----------|
| Admin | admin@codruair.md       | admin123  |
| User  | ion.popescu@example.com | client123 |

## Main rules

- every flight starts or ends in Chișinău (9 destinations);
- Airbus A320 with 30 rows × 6 seats; rows 1-3 are Business (price × 2.5);
- bookings close 2 hours before departure;
- cancellation is allowed up to 24 hours before departure;
- online check-in is open from 48 hours to 1 hour before departure;
- a seat can never be sold twice (a transaction with `SELECT ... FOR UPDATE` plus a unique index in MySQL);
- a flight with confirmed bookings cannot be deleted, only cancelled.

## API overview

| Method      | Route                               | Access | Description                                   |
|-------------|-------------------------------------|--------|-----------------------------------------------|
| POST        | /api/auth/register                  | public | create a user account                         |
| POST        | /api/auth/login                     | public | log in, returns a JWT (valid for 8 h)         |
| GET         | /api/flights?from&to&date&passengers| public | flights on the chosen day and nearby days     |
| GET         | /api/flights/:id                    | public | one flight with its taken seats               |
| POST        | /api/bookings                       | user   | create a booking                              |
| GET         | /api/bookings/my                    | user   | the user's bookings                           |
| POST        | /api/bookings/:pnr/cancel           | user   | cancel a booking and free its seats           |
| GET         | /api/bookings/lookup?pnr&lastName   | public | find a booking for check-in                   |
| POST        | /api/bookings/checkin               | public | check in the booking's passengers             |
| GET/POST    | /api/admin/flights                  | admin  | list and create flights                       |
| PUT/DELETE  | /api/admin/flights/:id              | admin  | edit and delete a flight                      |

The full list is in the report (`docs/`).

## Photos

The destination photos (`client/public/img/dest/`) and the home page background (`client/public/img/hero.jpg`,
Codrii Tigheci forest) come from Wikimedia Commons under CC BY / CC BY-SA licenses. Authors and licenses are listed
in `client/src/imageCredits.js` and shown on the "Despre noi" (About) page.
