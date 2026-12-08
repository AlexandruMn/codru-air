import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { Field, Alert } from '../components/ui.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (form.fullName.trim().split(/\s+/).length < 2) e.fullName = 'Introdu prenumele și numele.';
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(form.email.trim())) e.email = 'Adresa de e-mail nu este validă.';
    if (form.phone && !/^\+?[0-9 ]{8,15}$/.test(form.phone.trim())) e.phone = 'Telefon invalid (ex. +37369123456).';
    if (form.password.length < 8 || !/[0-9]/.test(form.password) || !/[A-Za-z]/.test(form.password))
      e.password = 'Minim 8 caractere, cu litere și cifre.';
    if (form.confirm !== form.password) e.confirm = 'Parolele nu coincid.';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e); setError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const { confirm: _c, ...data } = form;
      await register(data);
      navigate(state?.from || '/', { replace: true });
    } catch (err) {
      setErrors(err.fields);
      setError(err.message === 'Date invalide.' ? '' : err.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="container section auth-page">
      <form className="card form" onSubmit={submit} noValidate>
        <h1>Cont nou</h1>
        <Alert>{error}</Alert>
        <Field label="Nume complet" error={errors.fullName}><input autoComplete="name" value={form.fullName} onChange={set('fullName')} /></Field>
        <Field label="E-mail" error={errors.email}><input type="email" autoComplete="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Telefon (opțional)" error={errors.phone}><input type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Parolă" error={errors.password} hint="Minim 8 caractere, cu litere și cifre.">
          <input type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
        <Field label="Confirmă parola" error={errors.confirm}><input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} /></Field>
        <button className="btn btn-block" disabled={busy}>{busy ? 'Se creează…' : 'Creează contul'}</button>
        <p className="muted center">Ai deja cont? <Link to="/autentificare" state={state}>Autentifică-te</Link></p>
      </form>
    </div>
  );
}
