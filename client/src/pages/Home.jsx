import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SearchForm from '../components/SearchForm.jsx';
import { api, money, todayIso } from '../api.js';
import { cityBg } from '../components/ui.jsx';
import { CheckIcon } from '../components/icons.jsx';

export default function Home() {
  const [deals, setDeals] = useState([]);
  const navigate = useNavigate();

  useEffect(() => { api('/deals').then(setDeals).catch(() => setDeals([])); }, []);

  const searchTo = (code) =>
    navigate(`/zboruri?${new URLSearchParams({ from: 'RMO', to: code, date: todayIso(), passengers: 1 })}`);

  return (
    <>
      <section className="hero">
        <div className="container">
          <p className="kicker">Zboruri directe din Chișinău</p>
          <h1>Roma în 2 ore și 30 de minute.<br /><span>Direct din Chișinău, fără escală.</span></h1>
          <p className="lead">Zburăm din Chișinău spre 9 orașe. Biletul spre București pornește de la 49 €, iar locul pe care îl alegi pe hartă e inclus în preț.</p>
          <SearchForm />
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Oferte din Chișinău</h2>
          <Link to="/destinatii">Toate destinațiile →</Link>
        </div>
        <div className="deal-grid">
          {deals.map((d) => (
            <button key={d.code} className="deal-card" style={cityBg(d.code)} onClick={() => searchTo(d.code)}>
              <span className="deal-city">{d.city}</span>
              <span className="deal-country">{d.country} · {d.code}</span>
              <span className="deal-price">de la <b>{money(d.price_from)}</b></span>
            </button>
          ))}
          {!deals.length && <p className="muted">Se încarcă ofertele…</p>}
        </div>
      </section>

      <section className="features">
        <div className="container split">
          <div>
            <h2>Locul îl alegi tu, înainte de plată</h2>
            <p>
              La rezervare vezi tot avionul, rând cu rând. Primele trei rânduri sunt Business, cu mai mult loc pentru picioare;
              de la rândul 4 începe Economy. Locurile gri sunt deja luate.
            </p>
            <ol className="steps">
              <li><b>Cauți zborul</b> după dată. Dacă ziua ta e plină, îți arătăm și zborurile cu trei zile înainte și după.</li>
              <li><b>Alegi locul</b> pentru fiecare pasager, până la șase pe aceeași rezervare.</li>
              <li><b>Faci check-in</b> cu 48 de ore înainte și primești cartea de îmbarcare în browser.</li>
            </ol>
            <p className="note"><CheckIcon size={18} /> Te-ai răzgândit? Anulezi din cont până cu 24 de ore înainte de plecare.</p>
          </div>
          <figure className="seat-preview">
            <img src="/img/harta-locuri.png" alt="Harta locurilor din avion: locurile 2C și 2D alese, locurile gri sunt ocupate" loading="lazy" />
            <figcaption>Zborul CR201 Chișinău - Roma: doi pasageri, locurile 2C și 2D, la Business.</figcaption>
          </figure>
        </div>
      </section>

      <section className="container section cta">
        <div>
          <h2>Ai deja un bilet?</h2>
          <p>Introdu codul rezervării și numele de familie ca să faci check-in.</p>
        </div>
        <Link className="btn btn-lg" to="/check-in">Fă check-in</Link>
      </section>
    </>
  );
}
