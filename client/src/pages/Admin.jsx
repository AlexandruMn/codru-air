import { useCallback, useEffect, useState } from 'react';
import { api, money, STATUS_LABEL } from '../api.js';
import { Alert, Field, StatusBadge } from '../components/ui.jsx';

const TABS = [['flights', 'Zboruri'], ['bookings', 'Rezervări'], ['messages', 'Mesaje']];
const EMPTY = { flight_number: '', origin: 'RMO', destination: '', departure_time: '', arrival_time: '', base_price: '', status: 'scheduled' };

export default function Admin() {
  const [tab, setTab] = useState('flights');
  const [stats, setStats] = useState(null);
  const loadStats = useCallback(() => api('/admin/stats').then(setStats).catch(() => {}), []);
  useEffect(() => { loadStats(); }, [loadStats]);

  return (
    <div className="container section">
      <h1>Panou de administrare</h1>
      {stats && (
        <div className="stat-cards">
          <div><b>{stats.upcoming_flights}</b><span>zboruri programate</span></div>
          <div><b>{stats.confirmed_bookings}</b><span>rezervări confirmate</span></div>
          <div><b>{stats.passengers}</b><span>pasageri</span></div>
          <div><b>{money(stats.revenue)}</b><span>vânzări</span></div>
          <div><b>{stats.clients}</b><span>clienți</span></div>
          <div><b>{stats.messages}</b><span>mesaje</span></div>
        </div>
      )}
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'tab active' : 'tab'} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tab === 'flights' && <FlightsAdmin onChange={loadStats} />}
      {tab === 'bookings' && <SimpleTable path="/admin/bookings" columns={[
        ['pnr', 'PNR'], ['full_name', 'Client'], ['email', 'E-mail'],
        [(r) => `${r.flight_number} ${r.origin}→${r.destination}`, 'Zbor'],
        [(r) => r.departure_time.slice(0, 16), 'Plecare'], ['passengers', 'Pas.'],
        [(r) => money(r.total_price), 'Total'], [(r) => <StatusBadge status={r.status} />, 'Status'],
        [(r) => r.created_at.slice(0, 16), 'Creată']]} />}
      {tab === 'messages' && <SimpleTable path="/admin/messages" columns={[
        [(r) => r.created_at.slice(0, 16), 'Data'], ['name', 'Nume'], ['email', 'E-mail'], ['subject', 'Subiect'],
        [(r) => <span className="pre">{r.message}</span>, 'Mesaj']]} />}
    </div>
  );
}

function SimpleTable({ path, columns }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api(path).then(setRows).catch((e) => setError(e.message)); }, [path]);
  if (error) return <Alert>{error}</Alert>;
  if (!rows) return <p className="muted">Se încarcă…</p>;
  if (!rows.length) return <p className="muted">Nu există înregistrări.</p>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr>{columns.map(([, h]) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || r.pnr || i}>
              {columns.map(([c, h]) => <td key={h}>{typeof c === 'function' ? c(r) : r[c]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FlightsAdmin({ onChange }) {
  const [airports, setAirports] = useState([]);
  const [filter, setFilter] = useState({ date: '', route: '' });
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null); // null = închis, {} = zbor nou, {id,...} = editare
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });

  const load = useCallback(() => {
    api(`/admin/flights?${new URLSearchParams(filter)}`).then(setRows).catch((e) => setMessage({ type: 'error', text: e.message }));
  }, [filter]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api('/airports').then(setAirports); }, []);

  const routes = airports.filter((a) => a.code !== 'RMO').flatMap((a) => [`RMO-${a.code}`, `${a.code}-RMO`]);

  const open = (f) => {
    setErrors({});
    setEditing(f ? { ...f, departure_time: f.departure_time.slice(0, 16).replace(' ', 'T'), arrival_time: f.arrival_time.slice(0, 16).replace(' ', 'T') } : { ...EMPTY });
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing.id) await api(`/admin/flights/${editing.id}`, { method: 'PUT', body: editing });
      else await api('/admin/flights', { method: 'POST', body: editing });
      setMessage({ type: 'success', text: editing.id ? `Zborul ${editing.flight_number} a fost actualizat.` : `Zborul ${editing.flight_number} a fost adăugat.` });
      setEditing(null); load(); onChange();
    } catch (err) { setErrors(err.fields); if (!Object.keys(err.fields).length) setMessage({ type: 'error', text: err.message }); }
  };

  const remove = async (f) => {
    try {
      await api(`/admin/flights/${f.id}`, { method: 'DELETE' });
      setMessage({ type: 'success', text: `Zborul ${f.flight_number} din ${f.departure_time.slice(0, 16)} a fost șters.` });
      load(); onChange();
    } catch (err) { setMessage({ type: 'error', text: err.message }); }
  };

  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  return (
    <>
      <div className="toolbar">
        <input type="date" value={filter.date} onChange={(e) => setFilter({ ...filter, date: e.target.value })} aria-label="Data" />
        <select value={filter.route} onChange={(e) => setFilter({ ...filter, route: e.target.value })} aria-label="Ruta">
          <option value="">Toate rutele</option>
          {routes.map((r) => <option key={r} value={r}>{r.replace('-', ' → ')}</option>)}
        </select>
        {(filter.date || filter.route) && <button className="btn btn-ghost btn-sm" onClick={() => setFilter({ date: '', route: '' })}>Resetează</button>}
        <span className="spacer" />
        <button className="btn" onClick={() => open(null)}>+ Zbor nou</button>
      </div>
      <Alert type={message.type}>{message.text}</Alert>

      {editing && (
        <form className="card form admin-form" onSubmit={save} noValidate>
          <h3>{editing.id ? `Editare zbor ${editing.flight_number}` : 'Zbor nou'}</h3>
          <div className="grid-4">
            <Field label="Număr zbor" error={errors.flight_number}><input value={editing.flight_number} onChange={set('flight_number')} placeholder="CR105" /></Field>
            <Field label="De la" error={errors.origin}>
              <select value={editing.origin} onChange={set('origin')}>{airports.map((a) => <option key={a.code} value={a.code}>{a.city} ({a.code})</option>)}</select>
            </Field>
            <Field label="Spre" error={errors.destination}>
              <select value={editing.destination} onChange={set('destination')}>
                <option value="">—</option>{airports.map((a) => <option key={a.code} value={a.code}>{a.city} ({a.code})</option>)}
              </select>
            </Field>
            <Field label="Status" error={errors.status}>
              <select value={editing.status} onChange={set('status')}>{Object.entries(STATUS_LABEL).slice(0, 3).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </Field>
            <Field label="Plecare" error={errors.departure_time}><input type="datetime-local" value={editing.departure_time} onChange={set('departure_time')} /></Field>
            <Field label="Sosire" error={errors.arrival_time}><input type="datetime-local" value={editing.arrival_time} onChange={set('arrival_time')} /></Field>
            <Field label="Preț Economy (EUR)" error={errors.base_price}><input type="number" min="10" step="1" value={editing.base_price} onChange={set('base_price')} /></Field>
          </div>
          <div className="actions">
            <button className="btn">Salvează</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Renunță</button>
          </div>
        </form>
      )}

      {!rows ? <p className="muted">Se încarcă…</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Zbor</th><th>Rută</th><th>Plecare</th><th>Sosire</th><th>Preț</th><th>Locuri libere</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.id}>
                  <td><b>{f.flight_number}</b></td>
                  <td>{f.origin_city} → {f.destination_city}</td>
                  <td>{f.departure_time.slice(0, 16)}</td>
                  <td>{f.arrival_time.slice(11, 16)}</td>
                  <td>{money(f.base_price)}</td>
                  <td>{f.seats_left} / {f.rows_count * 6}</td>
                  <td><StatusBadge status={f.status} /></td>
                  <td className="row-actions">
                    <button className="btn btn-sm btn-ghost" onClick={() => open(f)}>Editează</button>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(f)}>Șterge</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 100 && <p className="muted small">Se afișează primele 100 de zboruri. Folosește filtrele pentru restul.</p>}
        </div>
      )}
    </>
  );
}
