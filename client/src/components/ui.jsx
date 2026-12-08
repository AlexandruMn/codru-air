// Componente mici, folosite în mai multe pagini
import { duration, money, time, shortDate, STATUS_LABEL } from '../api.js';
import { PlaneIcon } from './icons.jsx';

// Câmp de formular cu etichetă și mesaj de eroare
export function Field({ label, error, children, hint }) {
  return (
    <label className={error ? 'field has-error' : 'field'}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Alert({ type = 'error', children }) {
  if (!children) return null;
  return <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
}

// Fotografia orașului (public/img/dest/COD.jpg), întunecată spre partea de jos ca textul alb să se citească
export const cityBg = (code) => ({
  backgroundImage: `linear-gradient(180deg, rgba(8, 20, 13, 0) 35%, rgba(8, 20, 13, .78) 100%), url(/img/dest/${code}.jpg)`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundColor: '#24362b',
});

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status] || status}</span>;
}

// Un rând din lista de rezultate ale căutării
export function FlightCard({ flight, passengers, onSelect }) {
  const soldOut = !flight.available;
  return (
    <article className={soldOut ? 'flight-card disabled' : 'flight-card'}>
      <div className="fc-route">
        <div className="fc-point">
          <strong>{time(flight.departure_time)}</strong>
          <span>{flight.origin_city} · {flight.origin}</span>
        </div>
        <div className="fc-line">
          <span>{duration(flight.departure_time, flight.arrival_time)}</span>
          <div className="line"><span className="plane"><PlaneIcon size={18} /></span></div>
          <span>Direct · {flight.flight_number}</span>
        </div>
        <div className="fc-point right">
          <strong>{time(flight.arrival_time)}</strong>
          <span>{flight.destination_city} · {flight.destination}</span>
        </div>
      </div>
      <div className="fc-side">
        <span className="muted">{shortDate(flight.departure_time)}</span>
        {flight.status !== 'scheduled' && <StatusBadge status={flight.status} />}
        <span className="fc-price">de la <b>{money(flight.base_price)}</b></span>
        <span className="muted small">Business {money(flight.business_price)} · {flight.seats_left} locuri libere</span>
        <button className="btn" disabled={soldOut} onClick={() => onSelect(flight)}>
          {soldOut ? (flight.status === 'cancelled' ? 'Anulat' : 'Locuri insuficiente') : `Alege (${passengers} pas.)`}
        </button>
      </div>
    </article>
  );
}

// Cartea de îmbarcare afișată după check-in
export function BoardingPass({ booking, passenger }) {
  const f = booking.flight;
  return (
    <div className="boarding-pass">
      <div className="bp-main">
        <div className="bp-head"><span className="brand light small"><img src="/logo.svg" alt="" width="22" height="22" />Codru <b>Air</b></span><span>CARTE DE ÎMBARCARE</span></div>
        <div className="bp-route">
          <div><small>De la</small><strong>{f.origin}</strong><span>{f.origin_city}</span></div>
          <span className="plane"><PlaneIcon size={26} /></span>
          <div><small>Spre</small><strong>{f.destination}</strong><span>{f.destination_city}</span></div>
        </div>
        <div className="bp-grid">
          <div><small>Pasager</small><b>{passenger.last_name.toUpperCase()} / {passenger.first_name.toUpperCase()}</b></div>
          <div><small>Zbor</small><b>{f.flight_number}</b></div>
          <div><small>Data</small><b>{shortDate(f.departure_time)}</b></div>
          <div><small>Îmbarcare</small><b>{boardingTime(f.departure_time)}</b></div>
          <div><small>Loc</small><b>{passenger.seat}</b></div>
          <div><small>Clasa</small><b>{passenger.cabin === 'business' ? 'Business' : 'Economy'}</b></div>
        </div>
      </div>
      <div className="bp-stub">
        <small>PNR</small><b>{booking.pnr}</b>
        <small>Loc</small><b>{passenger.seat}</b>
        <div className="barcode" aria-hidden="true" />
      </div>
    </div>
  );
}

// Îmbarcarea începe cu 40 de minute înainte de plecare
function boardingTime(dep) {
  const d = new Date(dep.replace(' ', 'T'));
  d.setMinutes(d.getMinutes() - 40);
  return d.toTimeString().slice(0, 5);
}
