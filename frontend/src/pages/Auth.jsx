import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { request, setToken, toUser } from '../api.js';

const Card = ({ title, sub, children }) => (
  <div className="auth card">
    <span className="crest lg">M</span>
    <h1>{title}</h1>
    {sub && <p className="muted">{sub}</p>}
    {children}
  </div>
);

export function Login() {
  const { setUser } = useStore();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const data = await request('/api/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: email.trim(), password: p },
      });
      setToken(data.token);
      setUser(toUser(data.user));
      nav('/dashboard');
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="MNUC Campus Booking Platform" sub="Sign in to book campus resources.">
      <form onSubmit={submit}>
        <label>School email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="1234.5678@students.mnu.ac.ke" autoComplete="username" required />
        </label>
        <label>Password
          <input type="password" value={p} onChange={(e) => setP(e.target.value)}
            autoComplete="current-password" required />
        </label>
        <div className="right"><Link to="/forgot-password">Forgot password?</Link></div>
        {err && <p className="field-err" role="alert">{err}</p>}
        <button className="w" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
      </form>
      <p className="muted center">Don’t have an account? <Link to="/register">Create an account</Link></p>
    </Card>
  );
}

export function Register() {
  const { toast } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const mismatch = f.confirm !== '' && f.confirm !== f.password;
  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return;
    setErr('');
    setBusy(true);
    try {
      await request('/api/auth/register', {
        method: 'POST',
        auth: false,
        body: { full_name: f.name.trim(), email: f.email.trim(), password: f.password },
      });
      toast('Account created. Please log in.');
      nav('/login');
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Create an account">
      <form onSubmit={submit}>
        <label>Full name
          <input value={f.name} onChange={set('name')} placeholder="e.g. Jane Wanjiru"
            autoComplete="name" maxLength={60} required />
        </label>
        <label>School email
          <input type="email" value={f.email} onChange={set('email')}
            placeholder="1234.5678@students.mnu.ac.ke" autoComplete="username" required />
        </label>
        <label>Password
          <input type="password" value={f.password} onChange={set('password')}
            minLength={8} maxLength={72} autoComplete="new-password" required />
        </label>
        <label>Confirm password
          <input type="password" value={f.confirm} onChange={set('confirm')}
            autoComplete="new-password" aria-invalid={mismatch} required />
        </label>
        {mismatch && <p className="field-err" role="alert">Passwords don’t match.</p>}
        {err && <p className="field-err" role="alert">{err}</p>}
        <button className="w" disabled={busy || mismatch}>{busy ? 'Registering…' : 'Register'}</button>
      </form>
      <p className="muted center">Already have an account? <Link to="/login">Login</Link></p>
    </Card>
  );
}

export function Forgot() {
  const [sent, setSent] = useState(false);
  return (
    <Card title="Reset password" sub="Enter your email and we’ll send a reset link.">
      {sent
        ? <p className="msg info">If an account exists for that email, a reset link has been sent.</p>
        : <form onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
            <label>Email<input type="email" placeholder="1234.5678@students.mnu.ac.ke" required /></label>
            <button className="w">Request password reset</button>
          </form>}
      <p><Link to="/login">Back to login</Link></p>
    </Card>
  );
}