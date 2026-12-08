import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { MenuIcon, CloseIcon } from './icons.jsx';
import { useAuth } from '../AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // la schimbarea paginii: închidem meniul mobil și urcăm sus
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <header className="site-header">
        <div className="container header-row">
          <Link to="/" className="brand">
            <img src="/logo.svg" alt="" width="40" height="40" />
            <span>Codru <b>Air</b></span>
          </Link>
          <button className="menu-toggle" aria-label="Meniu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <CloseIcon size={26} /> : <MenuIcon size={26} />}</button>
          <nav className={open ? 'nav open' : 'nav'}>
            <NavLink to="/" end>Acasă</NavLink>
            <NavLink to="/destinatii">Destinații</NavLink>
            <NavLink to="/check-in">Check-in</NavLink>
            <NavLink to="/despre">Despre noi</NavLink>
            <NavLink to="/contact">Contact</NavLink>
            {user?.role === 'admin' && <NavLink to="/admin">Administrare</NavLink>}
            {user ? (
              <>
                <NavLink to="/rezervarile-mele">Rezervările mele</NavLink>
                <button className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/'); }}>
                  Ieșire ({user.fullName.split(' ')[0]})
                </button>
              </>
            ) : (
              <NavLink to="/autentificare" className="btn btn-sm">Autentificare</NavLink>
            )}
          </nav>
        </div>
      </header>

      <main><Outlet /></main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <div className="brand light"><img src="/logo.svg" alt="" width="32" height="32" /><span>Codru <b>Air</b></span></div>
            <p>Zboruri directe din Chișinău spre 9 orașe din Europa și Turcia.</p>
          </div>
          <div>
            <h4>Călătorie</h4>
            <Link to="/destinatii">Destinații</Link>
            <Link to="/check-in">Check-in online</Link>
            <Link to="/rezervarile-mele">Rezervările mele</Link>
          </div>
          <div>
            <h4>Companie</h4>
            <Link to="/despre">Despre noi</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div>
            <h4>Contact</h4>
            <p>Aeroportul Internațional Chișinău<br />Bd. Dacia 80/3, MD-2026<br />+373 22 000 000<br />info@codruair.md</p>
          </div>
        </div>
        <p className="container copyright">© {new Date().getFullYear()} Codru Air. Proiect de studiu individual, ASEM, Tehnologii Web Avansate.</p>
      </footer>
    </>
  );
}
