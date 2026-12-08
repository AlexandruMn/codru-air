import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SearchForm from '../components/SearchForm.jsx';
import { FlightCard, Alert } from '../components/ui.jsx';
import { api, longDate } from '../api.js';

export default function SearchResults() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const query = Object.fromEntries(params);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(null); setError('');
    api(`/flights?${params}`)
      .then(setResult)
      .catch((e) => setError(Object.values(e.fields).join(' ') || e.message));
  }, [params]);

  const select = (f) => navigate(`/rezervare/${f.id}?pasageri=${query.passengers || 1}`);
  const pax = Number(query.passengers || 1);

  return (
    <div className="container section">
      <SearchForm key={params.toString()} initial={query} compact />
      <Alert>{error}</Alert>
      {!result && !error && <p className="muted">Căutăm zboruri…</p>}
      {result && (
        <>
          <h2 className="results-title">
            {query.date && `Zboruri ${longDate(`${query.date} 00:00:00`)}`}
          </h2>
          {result.exact.length ? (
            result.exact.map((f) => <FlightCard key={f.id} flight={f} passengers={pax} onSelect={select} />)
          ) : (
            <Alert type="info">Nu avem zboruri pe această rută în ziua aleasă. Vezi mai jos zilele apropiate.</Alert>
          )}
          {result.nearby.length > 0 && (
            <>
              <h3 className="results-sub">Zile apropiate (±3 zile)</h3>
              {result.nearby.map((f) => <FlightCard key={f.id} flight={f} passengers={pax} onSelect={select} />)}
            </>
          )}
          {!result.exact.length && !result.nearby.length && (
            <Alert type="info">Nu există zboruri în această perioadă. Încearcă altă dată.</Alert>
          )}
        </>
      )}
    </div>
  );
}
