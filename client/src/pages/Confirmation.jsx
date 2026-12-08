import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, money, time, longDate } from '../api.js';
import { Alert } from '../components/ui.jsx';
import { CheckIcon } from '../components/icons.jsx';

export default function Confirmation() {
  const { pnr } = useParams();
  const { state } = useLocation();
  const [booking, setBooking] = useState(state?.booking || null);
  const [error, setError] = useState('');

  // la reîncărcarea paginii, luăm rezervarea din lista utilizatorului
  useEffect(() => {
    if (booking) return;
    api('/bookings/my')
      .then((list) => {
        const b = list.find((x) => x.pnr === pnr);
        if (b) setBooking(b); else setError('Rezervarea nu a fost găsită.');
      })
      .catch((e) => setError(e.message));
  }, [booking, pnr]);

  if (error) return <div className="container section"><Alert>{error}</Alert></div>;
  if (!booking) return <p className="container section muted">Se încarcă…</p>;
  const f = booking.flight;

  return (
    <div className="container section narrow">
      <div className="card confirm">
        <div className="confirm-icon"><CheckIcon size={34} /></div>
        <h1>Rezervare confirmată</h1>
        <p>Codul rezervării (PNR):</p>
        <div className="pnr">{booking.pnr}</div>
        <p className="muted">Păstrează codul: îl folosești la check-in, împreună cu numele de familie.</p>

        <table className="table">
          <tbody>
            <tr><th>Zbor</th><td>{f.flight_number} · {f.origin_city} ({f.origin}) → {f.destination_city} ({f.destination})</td></tr>
            <tr><th>Plecare</th><td>{longDate(f.departure_time)}, ora {time(f.departure_time)}</td></tr>
            <tr><th>Sosire</th><td>ora {time(f.arrival_time)} (ora Chișinăului)</td></tr>
          </tbody>
        </table>

        <h2>Pasageri</h2>
        <table className="table">
          <thead><tr><th>Nume</th><th>Loc</th><th>Clasa</th><th>Preț</th></tr></thead>
          <tbody>
            {booking.passengers.map((p) => (
              <tr key={p.id}>
                <td>{p.first_name} {p.last_name}</td><td>{p.seat}</td>
                <td>{p.cabin === 'business' ? 'Business' : 'Economy'}</td><td>{money(p.price)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th colSpan="3">Total</th><th>{money(booking.total_price)}</th></tr></tfoot>
        </table>

        <div className="actions">
          <Link className="btn" to="/rezervarile-mele">Rezervările mele</Link>
          {booking.checkin_open && <Link className="btn btn-ghost" to={`/check-in?pnr=${booking.pnr}`}>Fă check-in acum</Link>}
        </div>
      </div>
    </div>
  );
}
