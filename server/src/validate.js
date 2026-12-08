// Validări comune pe server (datele din browser nu sunt de încredere)

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
export const PHONE_RE = /^\+?[0-9 ]{8,15}$/;
export const NAME_RE = /^[\p{L}][\p{L} .'-]{1,59}$/u;
export const PASSPORT_RE = /^[A-Z0-9]{6,12}$/;
export const IATA_RE = /^[A-Z]{3}$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const SEAT_RE = /^([1-9]|[1-9][0-9])([A-F])$/;

export const SEAT_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const BUSINESS_FACTOR = 2.5;

export const str = (v) => (typeof v === 'string' ? v.trim() : '');

// Prețul unui loc: rândurile Business costă de 2,5 ori mai mult
export function seatPrice(flight, seat) {
  const row = Number(SEAT_RE.exec(seat)[1]);
  const business = row <= flight.business_rows;
  return {
    cabin: business ? 'business' : 'economy',
    price: Math.round(flight.base_price * (business ? BUSINESS_FACTOR : 1) * 100) / 100,
  };
}

// Erori de validare: { camp: mesaj }
export function badRequest(res, errors) {
  return res.status(400).json({ error: 'Date invalide.', fields: errors });
}
