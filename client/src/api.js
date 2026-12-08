// Funcții pentru apelurile către API-ul Node.js
const TOKEN_KEY = 'codru_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || 'Eroare de rețea.');
    this.status = status;
    this.fields = body?.fields || {};
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, { error: 'Serverul nu răspunde. Verifică conexiunea.' });
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Formatări folosite în mai multe pagini
export const money = (v) => `${Number(v).toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`;

const asDate = (s) => new Date(s.replace(' ', 'T'));
export const time = (s) => s.slice(11, 16);
export const longDate = (s) =>
  asDate(s).toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const shortDate = (s) => asDate(s).toLocaleDateString('ro-RO', { weekday: 'short', day: 'numeric', month: 'short' });
export const duration = (a, b) => {
  const m = Math.round((asDate(b) - asDate(a)) / 60000);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const STATUS_LABEL = {
  scheduled: 'Programat', delayed: 'Întârziat', cancelled: 'Anulat', confirmed: 'Confirmată',
};
