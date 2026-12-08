-- Verificarea rapidă a datelor din baza codru_air
SHOW TABLES;
SELECT COUNT(*) AS zboruri FROM flights;
SELECT b.pnr, b.status, b.total_price, f.flight_number, f.destination
FROM bookings b JOIN flights f ON f.id = b.flight_id;
