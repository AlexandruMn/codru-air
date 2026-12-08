import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container section narrow center">
      <h1>404</h1>
      <p className="lead dark">Pagina căutată nu există sau a fost mutată.</p>
      <Link className="btn" to="/">Înapoi la pagina principală</Link>
    </div>
  );
}
