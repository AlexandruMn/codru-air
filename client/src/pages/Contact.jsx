import { useState } from 'react';
import { api } from '../api.js';
import { Field, Alert } from '../components/ui.jsx';

const EMPTY = { name: '', email: '', subject: '', message: '' };

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sending, setSending] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // aceleași reguli ca pe server, pentru un răspuns imediat
  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Introdu numele.';
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(form.email.trim())) e.email = 'Adresa de e-mail nu este validă.';
    if (form.subject.trim().length < 3) e.subject = 'Subiectul are minim 3 caractere.';
    if (form.message.trim().length < 10) e.message = 'Mesajul are minim 10 caractere.';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setSending(true);
    try {
      await api('/contact', { method: 'POST', body: form });
      setForm(EMPTY);
      setStatus({ type: 'success', text: 'Mulțumim! Mesajul a fost trimis, îți răspundem în cel mult o zi lucrătoare.' });
    } catch (err) {
      setErrors(err.fields);
      setStatus({ type: 'error', text: err.message });
    } finally { setSending(false); }
  };

  return (
    <div className="container section two-col">
      <div>
        <h1>Contact</h1>
        <p className="lead dark">Ai o întrebare despre zbor, bagaje sau rezervare? Scrie-ne.</p>
        <ul className="contact-list">
          <li><b>Telefon</b> +373 22 000 000 (zilnic, 07:00-22:00)</li>
          <li><b>E-mail</b> info@codruair.md</li>
          <li><b>Birou</b> Aeroportul Internațional Chișinău, Bd. Dacia 80/3</li>
        </ul>
      </div>
      <form className="card form" onSubmit={submit} noValidate>
        <Alert type={status.type}>{status.text}</Alert>
        <Field label="Nume" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
        <Field label="E-mail" error={errors.email}><input type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Subiect" error={errors.subject}><input value={form.subject} onChange={set('subject')} /></Field>
        <Field label="Mesaj" error={errors.message}><textarea rows="5" value={form.message} onChange={set('message')} /></Field>
        <button className="btn" disabled={sending}>{sending ? 'Se trimite…' : 'Trimite mesajul'}</button>
      </form>
    </div>
  );
}
