// All backend calls go through request(). The API URL comes from .env (VITE_API_URL).
const BASE = import.meta.env.VITE_API_URL;
if (!BASE) console.error('VITE_API_URL is not set. Copy .env.example to .env and restart the dev server.');

const TOKEN_KEY = 'mnuc_token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Admin pages only show when the role returned by the API is "Admin"
export const isAdmin = (user) => user?.role === 'Admin';

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

function messageFor(status, serverMsg, auth) {
  if (status === 401) return auth ? 'Your session has expired. Please log in again.' : serverMsg || 'Invalid username or password.';
  if (status === 403) return 'You don’t have permission to do that.';
  if (status === 409) return serverMsg || 'This conflicts with an existing record.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  return serverMsg || `Request failed (${status})`;
}

export async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Can’t reach the server. Check your connection and try again.', 0);
  }
  const data = await res.json().catch(() => null);

  // 401 on an authenticated request: clear the token and send the user to login
  if (res.status === 401 && auth) {
    clearToken();
    window.dispatchEvent(new Event('auth:logout'));
  }
  if (!res.ok) throw new ApiError(messageFor(res.status, data?.message || data?.error, auth), res.status, data);
  return data;
}

export async function login(username, password) {
  const data = await request('/api/auth/login', { method: 'POST', body: { username, password }, auth: false });
  setToken(data.token);
  return data;
}

export function register(f) {
  const body = {
    username: f.username,
    email: f.email,
    f_name: f.first,
    l_name: f.surname,
    school: f.school,
    dept: f.dept || null, // only SPAS has departments
    password: f.password,
  };
  if (f.middle) body.m_name = f.middle; // m_name is optional
  return request('/api/auth/register', { method: 'POST', body, auth: false });
}

export const logout = () => clearToken();
