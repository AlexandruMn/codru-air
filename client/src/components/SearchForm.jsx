// Formularul de căutare a zborurilor (pagina principală și pagina de rezultate)
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, todayIso } from '../api.js';
import { SwapIcon } from './icons.jsx';

let airportCache = null;

export default function SearchForm({ initial = {}, compact = false }) {
  const navigate = useNavigate();
  const [airports, setAirports] = useState(airportCache || []);
  const [form, setForm] = useState({
    from: initial.from || 'RMO',
    to: initial.to || '',
    date: initial.date || todayIso(),
    passengers: initial.passengers || '1',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (airportCache) return;
    api('/airports').then((a) => { airportCache = a; setAirports(a); }).catch(() => setAirports([]));
  }, []);

  // Codru Air zboară doar din și spre Chișinău: dacă una dintre părți nu e RMO, cealaltă devine RMO
  const update = (key, value) => {
    const next = { ...form, [key]: value };
    if (key === 'from' && value !== 'RMO') next.to = 'RMO';
    if (key === 'to' && value !== 'RMO' && next.from !== 'RMO') next.from = 'RMO';
    if (key === 'from' && value === 'RMO' && next.to === 'RMO') next.to = '';
    setForm(next);
    setError('');
  };

  const swap = () => { if (form.to) setForm({ ...form, from: form.to, to: form.from }); };

  const submit = (e) => {
    e.preventDefault();
    if (!form.to) return setError('Alege destinația.');
    if (form.from === form.to) return setError('Plecarea și destinația trebuie să fie diferite.');
    if (form.date < todayIso()) return setError('Alege o dată de azi încolo.');
    navigate(`/zboruri?${new URLSearchParams(form)}`);
  };

  const options = (exclude) => airports.filter((a) => a.code !== exclude).map((a) => (
    <option key={a.code} value={a.code}>{a.city} ({a.code})</option>
  ));

  return (
    <form className={compact ? 'search-form compact' : 'search-form'} onSubmit={submit} noValidate>
      <label>
        <span>De la</span>
        <select value={form.from} onChange={(e) => update('from', e.target.value)}>{options()}</select>
      </label>
      <button type="button" className="swap" onClick={swap} aria-label="Inversează plecarea și destinația"><SwapIcon size={18} /></button>
      <label>
        <span>Spre</span>
        <select value={form.to} onChange={(e) => update('to', e.target.value)}>
          <option value="">Alege destinația</option>
          {options(form.from)}
        </select>
      </label>
      <label>
        <span>Data</span>
        <input type="date" min={todayIso()} value={form.date} onChange={(e) => update('date', e.target.value)} />
      </label>
      <label className="pax">
        <span>Pasageri</span>
        <select value={form.passengers} onChange={(e) => update('passengers', e.target.value)}>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <button className="btn btn-accent" type="submit">Caută zboruri</button>
      {error && <p className="search-error" role="alert">{error}</p>}
    </form>
  );
}
