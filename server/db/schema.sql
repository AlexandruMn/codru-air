-- Codru Air - schema bazei de date (MySQL / MariaDB)

CREATE DATABASE IF NOT EXISTS codru_air CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE codru_air;

DROP TABLE IF EXISTS passengers;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS flights;
DROP TABLE IF EXISTS airports;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS users;

-- Utilizatori (clienți și administratori)
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(120) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  phone         VARCHAR(30),
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('client','admin') NOT NULL DEFAULT 'client',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Aeroporturi deservite
CREATE TABLE airports (
  code        CHAR(3) PRIMARY KEY,           -- cod IATA
  city        VARCHAR(80) NOT NULL,
  country     VARCHAR(80) NOT NULL,
  name        VARCHAR(120) NOT NULL,
  description VARCHAR(500),
  image       VARCHAR(200)
) ENGINE=InnoDB;

-- Zboruri programate
CREATE TABLE flights (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  flight_number  VARCHAR(10) NOT NULL,
  origin         CHAR(3) NOT NULL,
  destination    CHAR(3) NOT NULL,
  departure_time DATETIME NOT NULL,
  arrival_time   DATETIME NOT NULL,
  aircraft       VARCHAR(40) NOT NULL DEFAULT 'Airbus A320',
  rows_count     INT NOT NULL DEFAULT 30,      -- 30 rânduri x 6 locuri = 180
  business_rows  INT NOT NULL DEFAULT 3,       -- primele rânduri sunt Business
  base_price     DECIMAL(8,2) NOT NULL,        -- preț Economy, EUR
  status         ENUM('scheduled','delayed','cancelled') NOT NULL DEFAULT 'scheduled',
  CONSTRAINT fk_fl_origin FOREIGN KEY (origin) REFERENCES airports(code),
  CONSTRAINT fk_fl_dest   FOREIGN KEY (destination) REFERENCES airports(code),
  CONSTRAINT chk_route CHECK (origin <> destination),
  CONSTRAINT chk_times CHECK (arrival_time > departure_time),
  UNIQUE KEY uq_flight (flight_number, departure_time),
  INDEX idx_search (origin, destination, departure_time)
) ENGINE=InnoDB;

-- Rezervări (o rezervare = un cod PNR, unul sau mai mulți pasageri)
CREATE TABLE bookings (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  pnr          CHAR(6) NOT NULL UNIQUE,
  user_id      INT NOT NULL,
  flight_id    INT NOT NULL,
  total_price  DECIMAL(10,2) NOT NULL,
  status       ENUM('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bk_user   FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_bk_flight FOREIGN KEY (flight_id) REFERENCES flights(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Pasagerii unei rezervări, fiecare cu locul ales
CREATE TABLE passengers (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  booking_id   INT NOT NULL,
  flight_id    INT NOT NULL,
  first_name   VARCHAR(60) NOT NULL,
  last_name    VARCHAR(60) NOT NULL,
  passport     VARCHAR(20) NOT NULL,
  seat         VARCHAR(4)  NOT NULL,           -- ex. 12C
  cabin        ENUM('economy','business') NOT NULL,
  price        DECIMAL(8,2) NOT NULL,
  checked_in   BOOLEAN NOT NULL DEFAULT FALSE,
  seat_released TINYINT(1) NOT NULL DEFAULT 0, -- 1 după anularea rezervării
  -- locul ocupat efectiv: NULL după anulare, ca să poată fi rezervat din nou
  active_seat  VARCHAR(4) AS (IF(seat_released = 0, seat, NULL)) STORED,
  CONSTRAINT fk_ps_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_ps_flight  FOREIGN KEY (flight_id) REFERENCES flights(id) ON DELETE CASCADE,
  -- un loc poate fi ocupat de un singur pasager activ pe același zbor
  UNIQUE KEY uq_seat (flight_id, active_seat)
) ENGINE=InnoDB;

-- Mesaje trimise din pagina de contact
CREATE TABLE contact_messages (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  email      VARCHAR(150) NOT NULL,
  subject    VARCHAR(150) NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
