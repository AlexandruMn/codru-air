import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, time, longDate } from '../api.js';
import { Field, Alert, BoardingPass } from '../components/ui.jsx';

export default function CheckIn() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({ pnr: params.get('pnr') || '', lastName: params.get('nume') || '' });
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const find = async (e) => {
    e?.preventDefault();
    setError(''); setBooking(null);
    if (!/^[A-Za-z0-9]{6}$/.test(form.pnr.trim())) return setError('Codul rezervării are 6 caractere (ex. 2C32MQ).');
    if (!form.lastName.trim()) return setError('Introdu numele de familie al unui pasager.');
    setBusy(true);
    try {
      setBooking(await api(`/bookings/lookup?${new URLSearchParams({ pnr: form.pnr.trim(), lastName: form.lastName.trim() })}`));
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  // dacă venim din „Rezervările mele”, căutăm direct
  useEffect(() => { if (params.get('pnr') && params.get('nume')) find(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const checkIn = async () => {
    setBusy(true); setError('');
    try {
      setBooking(await api('/bookings/checkin', { method: 'POST', body: { pnr: booking.pnr, lastName: form.lastName.trim() } }));
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const done = booking?.passengers.every((p) => p.checked_in);

  return (
    <div className="container section narrow">
      <h1>Check-in online</h1>
      <p className="lead dark">Check-in-ul se deschide cu 48 de ore înainte de plecare și se închide cu o oră înainte.</p>
      <form className="card form inline-form" onSubmit={find} noValidate>
        <Field label="Codul rezervării (PNR)">
          <input value={form.pnr} maxLength="6" onChange={(e) => setForm({ ...form, pnr: e.target.value.toUpperCase() })} />
        </Field>
        <Field label="Numele de familie">
          <input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        </Field>
        <button className="btn" disabled={busy}>Caută rezervarea</button>
      </form>
      <Alert>{error}</Alert>

      {booking && (
        <div className="card">
          <h2>{booking.flight.origin_city} → {booking.flight.destination_city} <small className="muted">{booking.flight.flight_number}</small></h2>
          <p>{longDate(booking.flight.departure_time)}, ora {time(booking.flight.departure_time)}</p>
          <table className="table">
            <thead><tr><th>Pasager</th><th>Pașaport</th><th>Loc</th><th>Check-in</th></tr></thead>
            <tbody>
              {booking.passengers.map((p) => (
                <tr key={p.id}><td>{p.first_name} {p.last_name}</td><td>{p.passport}</td><td>{p.seat}</td><td>{p.checked_in ? 'făcut' : 'nu'}</td></tr>
              ))}
            </tbody>
          </table>
          {booking.status === 'cancelled' && <Alert>Această rezervare a fost anulată.</Alert>}
          {!done && booking.status === 'confirmed' && (
            booking.checkin_open
              ? <button className="btn btn-lg" onClick={checkIn} disabled={busy}>Fă check-in pentru toți pasagerii</button>
              : <Alert type="info">Check-in-ul pentru acest zbor nu este deschis acum. Revino cu cel mult 48 de ore înainte de plecare.</Alert>
          )}
          {done && booking.status === 'confirmed' && (
            <>
              <Alert type="success">Check-in finalizat. Prezintă cartea de îmbarcare la poartă, împreună cu pașaportul.</Alert>
              {booking.passengers.map((p) => <BoardingPass key={p.id} booking={booking} passenger={p} />)}
            </>
          )}
        </div>
      )}
    </div>
  );
}
