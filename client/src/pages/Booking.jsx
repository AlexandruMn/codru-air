import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, money, time, longDate, duration } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Field, Alert } from '../components/ui.jsx';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function Booking() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const count = Math.min(6, Math.max(1, Number(params.get('pasageri')) || 1));

  const [flight, setFlight] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [active, setActive] = useState(0); // pasagerul pentru care se alege locul
  const [passengers, setPassengers] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      firstName: i === 0 && user ? user.fullName.split(' ')[0] : '',
      lastName: i === 0 && user ? user.fullName.split(' ').slice(1).join(' ') : '',
      passport: '',
      seat: '',
    })));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => api(`/flights/${id}`).then(setFlight).catch((e) => setLoadError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const taken = useMemo(() => new Set(flight?.taken_seats || []), [flight]);
  const chosen = passengers.map((p) => p.seat);

  const priceOf = (seat) => {
    if (!seat || !flight) return 0;
    return parseInt(seat, 10) <= flight.business_rows ? flight.business_price : flight.base_price;
  };
  const total = passengers.reduce((s, p) => s + priceOf(p.seat), 0);

  const setField = (i, key, value) => {
    setPassengers((list) => list.map((p, j) => (j === i ? { ...p, [key]: value } : p)));
    setErrors((e) => ({ ...e, [`p${i}.${key}`]: undefined }));
  };

  const pickSeat = (seat) => {
    if (taken.has(seat)) return;
    const owner = chosen.indexOf(seat);
    if (owner !== -1 && owner !== active) return; // ocupat de alt pasager din aceeași rezervare
    setField(active, 'seat', owner === active ? '' : seat);
    // trecem automat la următorul pasager fără loc
    if (owner !== active) {
      const next = passengers.findIndex((p, j) => j !== active && !p.seat);
      if (next !== -1) setActive(next);
    }
  };

  const validate = () => {
    const e = {};
    passengers.forEach((p, i) => {
      if (p.firstName.trim().length < 2) e[`p${i}.firstName`] = 'Prenumele este obligatoriu.';
      if (p.lastName.trim().length < 2) e[`p${i}.lastName`] = 'Numele este obligatoriu.';
      if (!/^[A-Z0-9]{6,12}$/.test(p.passport.trim().toUpperCase().replace(/\s/g, '')))
        e[`p${i}.passport`] = '6-12 litere și cifre, ca în pașaport.';
      if (!p.seat) e[`p${i}.seat`] = 'Alege locul pe harta avionului.';
    });
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setSubmitError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const booking = await api('/bookings', { method: 'POST', body: { flightId: flight.id, passengers } });
      navigate(`/confirmare/${booking.pnr}`, { state: { booking } });
    } catch (err) {
      setErrors(err.fields);
      setSubmitError(err.message === 'Date invalide.' ? 'Verifică datele marcate cu roșu.' : err.message);
      if (err.status === 409) load(); // locul a fost luat între timp: reîncărcăm harta
    } finally { setSaving(false); }
  };

  if (loadError) return <div className="container section"><Alert>{loadError}</Alert></div>;
  if (!flight) return <p className="container section muted">Se încarcă zborul…</p>;

  const rows = Array.from({ length: flight.rows_count }, (_, i) => i + 1);

  return (
    <div className="container section">
      <div className="flight-summary card">
        <div>
          <span className="muted">{flight.flight_number} · {flight.aircraft}</span>
          <h1>{flight.origin_city} → {flight.destination_city}</h1>
          <p>{longDate(flight.departure_time)}, {time(flight.departure_time)} - {time(flight.arrival_time)} ({duration(flight.departure_time, flight.arrival_time)})</p>
        </div>
        <div className="prices">
          <span>Economy <b>{money(flight.base_price)}</b></span>
          <span>Business <b>{money(flight.business_price)}</b></span>
        </div>
      </div>

      <form className="booking-layout" onSubmit={submit} noValidate>
        <div>
          <h2>Pasageri</h2>
          {passengers.map((p, i) => (
            <fieldset key={i} className={i === active ? 'card pax-card active' : 'card pax-card'} onClick={() => setActive(i)}>
              <legend>Pasagerul {i + 1} {p.seat && <span className="seat-tag">Loc {p.seat}</span>}</legend>
              <div className="grid-2">
                <Field label="Prenume" error={errors[`p${i}.firstName`]}>
                  <input value={p.firstName} onChange={(e) => setField(i, 'firstName', e.target.value)} />
                </Field>
                <Field label="Nume" error={errors[`p${i}.lastName`]}>
                  <input value={p.lastName} onChange={(e) => setField(i, 'lastName', e.target.value)} />
                </Field>
              </div>
              <Field label="Număr pașaport" error={errors[`p${i}.passport`]} hint="Ex. AB1234567">
                <input value={p.passport} onChange={(e) => setField(i, 'passport', e.target.value.toUpperCase())} />
              </Field>
              {errors[`p${i}.seat`] && <p className="field-error">{errors[`p${i}.seat`]}</p>}
              {i !== active && <button type="button" className="link-btn" onClick={() => setActive(i)}>Alege locul pentru acest pasager</button>}
            </fieldset>
          ))}

          <div className="card total-card">
            {passengers.map((p, i) => (
              <div key={i} className="total-row">
                <span>{p.firstName || `Pasagerul ${i + 1}`} {p.seat ? `· ${p.seat} (${parseInt(p.seat, 10) <= flight.business_rows ? 'Business' : 'Economy'})` : '· fără loc'}</span>
                <span>{money(priceOf(p.seat))}</span>
              </div>
            ))}
            <div className="total-row grand"><span>Total</span><span>{money(total)}</span></div>
            <Alert>{submitError || errors.seats}</Alert>
            <button className="btn btn-lg btn-block" disabled={saving}>{saving ? 'Se confirmă…' : 'Confirmă rezervarea'}</button>
          </div>
        </div>

        <div>
          <h2>Alege locul <small className="muted">pentru pasagerul {active + 1}</small></h2>
          <div className="seat-legend">
            <span><i className="seat free" /> Liber</span>
            <span><i className="seat business" /> Business</span>
            <span><i className="seat mine" /> Ales</span>
            <span><i className="seat taken" /> Ocupat</span>
          </div>
          <div className="plane-body">
            <div className="seat-head"><span />{LETTERS.slice(0, 3).map((l) => <span key={l}>{l}</span>)}<span />{LETTERS.slice(3).map((l) => <span key={l}>{l}</span>)}</div>
            {rows.map((r) => (
              <div key={r} className={r === flight.business_rows ? 'seat-row cabin-end' : 'seat-row'}>
                <span className="row-no">{r}</span>
                {LETTERS.map((l, k) => {
                  const seat = `${r}${l}`;
                  const owner = chosen.indexOf(seat);
                  const cls = ['seat',
                    r <= flight.business_rows ? 'business' : 'free',
                    taken.has(seat) && 'taken',
                    owner !== -1 && 'mine',
                    owner === active && 'current'].filter(Boolean).join(' ');
                  return (
                    <span key={l} className={k === 3 ? 'aisle-gap' : undefined}>
                      <button type="button" className={cls} disabled={taken.has(seat)}
                        title={taken.has(seat) ? `${seat} ocupat` : `${seat} · ${money(priceOf(seat))}`}
                        onClick={() => pickSeat(seat)}>
                        {owner !== -1 ? owner + 1 : ''}
                      </button>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
