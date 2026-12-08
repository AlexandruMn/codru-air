import { IMAGE_CREDITS } from '../imageCredits.js';

export default function About() {
  return (
    <div className="container section narrow">
      <h1>Despre Codru Air</h1>
      <p className="lead dark">
        Codru Air este o companie aeriană fictivă din Republica Moldova, cu baza pe Aeroportul Internațional Chișinău.
        Numele vine de la Codrii Moldovei, pădurile din centrul țării, iar culoarea verde a mărcii le amintește.
      </p>
      <dl className="facts">
        <dt>Baza</dt><dd>Aeroportul Internațional Chișinău (RMO)</dd>
        <dt>Rute</dt><dd>9, toate directe: București, Istanbul, Atena, Viena, München, Roma, Paris, Londra, Barcelona</dd>
        <dt>Avioane</dt><dd>Airbus A320, 180 de locuri: 18 Business (rândurile 1-3) și 162 Economy</dd>
        <dt>Cel mai scurt zbor</dt><dd>Chișinău - București, o oră</dd>
        <dt>Cel mai lung zbor</dt><dd>Chișinău - Londra Luton, 3 ore și 40 de minute</dd>
      </dl>
      <h2>Ce promitem</h2>
      <ul className="checklist">
        <li>Prețuri afișate complet, cu locul ales inclus.</li>
        <li>Rânduri Business (1-3) cu mai mult spațiu, pentru cine vrea confort.</li>
        <li>Anulare gratuită din cont până cu 24 de ore înainte de plecare.</li>
        <li>Asistență în română, rusă și engleză.</li>
      </ul>
      <h2>Bagaje</h2>
      <table className="table">
        <thead><tr><th>Tarif</th><th>Bagaj de mână</th><th>Bagaj de cală</th></tr></thead>
        <tbody>
          <tr><td>Economy</td><td>1 x 10 kg (55×40×20 cm)</td><td>opțional, 23 kg</td></tr>
          <tr><td>Business</td><td>2 x 10 kg</td><td>2 x 32 kg incluse</td></tr>
        </tbody>
      </table>
      <h2>Fotografii</h2>
      <p className="muted small">
        Fotografiile destinațiilor sunt preluate de pe Wikimedia Commons și sunt folosite conform licențelor indicate.
      </p>
      <ul className="credits">
        {IMAGE_CREDITS.map((c) => (
          <li key={c.url}>
            <b>{c.what}</b>: <a href={c.url} target="_blank" rel="noreferrer">{c.title}</a>, autor {c.author}, {c.license}
          </li>
        ))}
      </ul>
    </div>
  );
}
