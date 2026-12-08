import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { Field, Alert } from '../components/ui.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return setError('Completează e-mailul și parola.');
    setBusy(true); setError('');
    try {
      const user = await login(form.email, form.password);
      navigate(state?.from || (user.role === 'admin' ? '/admin' : '/rezervarile-mele'), { replace: true });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="container section auth-page">
      <form className="card form" onSubmit={submit} noValidate>
        <h1>Autentificare</h1>
        {state?.from && <Alert type="info">Autentifică-te ca să continui rezervarea.</Alert>}
        <Alert>{error}</Alert>
        <Field label="E-mail"><input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Parolă"><input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <button className="btn btn-block" disabled={busy}>{busy ? 'Se verifică…' : 'Intră în cont'}</button>
        <p className="muted center">Nu ai cont? <Link to="/inregistrare" state={state}>Creează unul</Link></p>
      </form>
    </div>
  );
}
