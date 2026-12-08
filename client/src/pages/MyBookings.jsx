import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, time, longDate } from '../api.js';
import { Alert, BoardingPass, StatusBadge } from '../components/ui.jsx';

export default function MyBookings() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(''); // PNR-ul pentru care se cere confirmarea anulării
  const [message, setMessage] = useState('');

  useEffect(() => { api('/bookings/my').then(setList).catch((e) => setError(e.message)); }, []);

  const cancel = async (pnr) => {
    setError(''); setMessage('');
    try {
      const updated = await api(`/bookings/${pnr}/cancel`, { method: 'POST' });
      setList((l) => l.map((b) => (b.pnr === pnr ? updated : b)));
      setMessage(`Rezervarea ${pnr} a fost anulată. Locurile au fost eliberate.`);
    } catch (e) { setError(e.message); } finally { setConfirming(''); }
  };

  if (!list && !error) return <p className="container section muted">Se încarcă rezervările…</p>;

  const now = new Date();
  const upcoming = (list || []).filter((b) => new Date(b.flight.departure_time.replace(' ', 'T')) >= now);
  const past = (list || []).filter((b) => !upcoming.includes(b));

  const render = (b) => (
    <article key={b.pnr} className={`card booking-card ${b.status}`}>
      <div className="bk-head">
        <div>
          <span className="muted">PNR</span> <b className="pnr-small">{b.pnr}</b> <StatusBadge status={b.status} />
          {b.flight.status !== 'scheduled' && <StatusBadge status={b.flight.status} />}
        </div>
        <b>{money(b.total_price)}</b>
      </div>
      <h3>{b.flight.origin_city} → {b.flight.destination_city} <small className="muted">{b.flight.flight_number}</small></h3>
      <p>{longDate(b.flight.departure_time)}, {time(b.flight.departure_time)} - {time(b.flight.arrival_time)}</p>
      <p className="muted">
        {b.passengers.map((p) => `${p.first_name} ${p.last_name} (loc ${p.seat}${p.checked_in ? ', check-in făcut' : ''})`).join(' · ')}
      </p>
      <div className="actions">
        {b.checkin_open && !b.passengers.every((p) => p.checked_in) &&
          <Link className="btn btn-sm" to={`/check-in?pnr=${b.pnr}&nume=${encodeURIComponent(b.passengers[0].last_name)}`}>Check-in</Link>}
        {b.can_cancel && (confirming === b.pnr ? (
          <>
            <span>Sigur anulezi?</span>
            <button className="btn btn-sm btn-danger" onClick={() => cancel(b.pnr)}>Da, anulează</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirming('')}>Nu</button>
          </>
        ) : (
          <button className="btn btn-sm btn-ghost" onClick={() => setConfirming(b.pnr)}>Anulează rezervarea</button>
        ))}
      </div>
      {b.status === 'confirmed' && b.passengers.filter((p) => p.checked_in).map((p) => (
        <BoardingPass key={p.id} booking={b} passenger={p} />
      ))}
    </article>
  );

  return (
    <div className="container section">
      <h1>Rezervările mele</h1>
      <Alert>{error}</Alert>
      <Alert type="success">{message}</Alert>
      {list && !list.length && (
        <div className="card center">
          <p>Nu ai încă nicio rezervare.</p>
          <Link className="btn" to="/">Caută un zbor</Link>
        </div>
      )}
      {upcoming.length > 0 && <><h2>Zboruri viitoare</h2>{upcoming.map(render)}</>}
      {past.length > 0 && <><h2>Zboruri trecute</h2>{past.map(render)}</>}
    </div>
  );
}
