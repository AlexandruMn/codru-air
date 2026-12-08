import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import SearchResults from './pages/SearchResults.jsx';
import Booking from './pages/Booking.jsx';
import Confirmation from './pages/Confirmation.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import MyBookings from './pages/MyBookings.jsx';
import CheckIn from './pages/CheckIn.jsx';
import Destinations from './pages/Destinations.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import Admin from './pages/Admin.jsx';
import NotFound from './pages/NotFound.jsx';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource-variable/bricolage-grotesque';
import './styles.css';

// Protejează paginile care cer cont (și, opțional, rol de administrator)
function Protected({ children, admin = false }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <p className="container muted">Se încarcă…</p>;
  if (!user) return <Navigate to="/autentificare" replace state={{ from: location.pathname + location.search }} />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="zboruri" element={<SearchResults />} />
            <Route path="rezervare/:id" element={<Protected><Booking /></Protected>} />
            <Route path="confirmare/:pnr" element={<Protected><Confirmation /></Protected>} />
            <Route path="autentificare" element={<Login />} />
            <Route path="inregistrare" element={<Register />} />
            <Route path="rezervarile-mele" element={<Protected><MyBookings /></Protected>} />
            <Route path="check-in" element={<CheckIn />} />
            <Route path="destinatii" element={<Destinations />} />
            <Route path="despre" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="admin" element={<Protected admin><Admin /></Protected>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
