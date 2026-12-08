import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, money, todayIso } from '../api.js';
import { cityBg } from '../components/ui.jsx';

export default function Destinations() {
  const [list, setList] = useState([]);
  const navigate = useNavigate();
  useEffect(() => { api('/deals').then(setList).catch(() => setList([])); }, []);

  const [filter, setFilter] = useState('');
  const shown = list.filter((d) =>
    `${d.city} ${d.country} ${d.code}`.toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <div className="container section">
      <h1>Destinații</h1>
      <p className="lead dark">Toate zborurile Codru Air sunt directe și pleacă din Chișinău (RMO).</p>
      <input className="filter" placeholder="Caută oraș sau țară…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <div className="dest-grid">
        {shown.map((d) => (
          <article key={d.code} className="dest-card">
            <div className="dest-img" style={cityBg(d.code)}><span>{d.code}</span></div>
            <div className="dest-body">
              <h3>{d.city} <small>{d.country}</small></h3>
              <p>{d.description}</p>
              <div className="dest-foot">
                <span>de la <b>{money(d.price_from)}</b></span>
                <button className="btn btn-sm"
                  onClick={() => navigate(`/zboruri?${new URLSearchParams({ from: 'RMO', to: d.code, date: todayIso(), passengers: 1 })}`)}>
                  Vezi zboruri
                </button>
              </div>
            </div>
          </article>
        ))}
        {list.length > 0 && !shown.length && <p className="muted">Nicio destinație nu corespunde căutării.</p>}
      </div>
    </div>
  );
}
