import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login, register } from '../api.js';
import { useStore } from '../store.jsx';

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
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await login(u.trim(), p);
      const au = data.user || {};
      setUser({ ...au, first: au.f_name || au.username || u.trim() });
      nav('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="MNUC Campus Booking Platform" sub="Sign in to book campus resources.">
      <form onSubmit={submit}>
        <label>Username<input value={u} onChange={(e) => setU(e.target.value)} placeholder="Admission Number" required /></label>
        <label>Password<input type="password" value={p} onChange={(e) => setP(e.target.value)} required /></label>
        <div className="right"><Link to="/forgot-password">Forgot password?</Link></div>
        {error && <p className="field-err" role="alert">{error}</p>}
        <button className="w" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
      </form>
      <p className="muted center">Don’t have an account? <Link to="/register">Create an account</Link></p>
    </Card>
  );
}

export function Register() {
  const { toast } = useStore();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [f, setF] = useState({ email: '', fullname: '', username: '', password: '', confirm: '', school: '', dept: '' });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value, ...(k === 'school' ? { dept: '' } : {}) }));
  const mismatch = f.confirm !== '' && f.confirm !== f.password;

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return;
    if(f.fullname.trim().split(' ').length < 2) {
      setError('Please enter your full name (first and last name).');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await register(f);
      toast('Account created. Please log in.');
      nav('/login');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const field = (k, label, props = {}) => (
    <label>{label}<input value={f[k]} onChange={set(k)} required={k !== 'middle'} {...props} /></label>
  );

  return (
    <Card title="Create an account">
      <form onSubmit={submit}>
        {field('email', 'Email', { type: 'email', placeholder: '1234.5678@students.mnu.ac.ke' })}
        {field('fullname', 'Full name', { placeholder: 'First Middle Surname' })}
        {field('username', 'Username', { placeholder: 'Admission Number' })}
        {field('password', 'Password', { type: 'password', minLength: 8, autoComplete: 'new-password' })}
        {field('confirm', 'Confirm password', { type: 'password', autoComplete: 'new-password', 'aria-invalid': mismatch })}
        {mismatch && <p className="field-err" role="alert">Passwords don’t match.</p>}
        <label>School
          <select value={f.school} onChange={set('school')} required>
            <option value="">Select school</option>
            {['SPAS', 'SBEH', 'SHS'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        {f.school === 'SPAS' && (
          <label>Department
            <select value={f.dept} onChange={set('dept')} required>
              <option value="">Select department</option><option>DCIT</option><option>DEHES</option>
            </select>
          </label>
        )}
        {error && <p className="field-err" role="alert">{error}</p>}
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
