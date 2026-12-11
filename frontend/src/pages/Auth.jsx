import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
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
  const submit = (e) => {
    e.preventDefault();
    setUser({ name: u, first: u, role: u.trim().toLowerCase() === 'admin' ? 'admin' : 'student' });
    nav('/dashboard');
  };
  return (
    <Card title="MNUC Campus Booking Platform" sub="Sign in to book campus resources.">
      <form onSubmit={submit}>
        <label>Username<input value={u} onChange={(e) => setU(e.target.value)} placeholder="Admission Number" required /></label>
        <label>Password<input type="password" value={p} onChange={(e) => setP(e.target.value)} required /></label>
        <div className="right"><Link to="/forgot-password">Forgot password?</Link></div>
        <button className="w">Login</button>
      </form>
      <p className="muted center">Don’t have an account? <Link to="/register">Create an account</Link></p>
      <p className="muted">Demo: username “admin” opens the admin view.</p>
    </Card>
  );
}

export function Register() {
  const { setPending } = useStore();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ email: '', first: '', middle: '', surname: '', username: '', password: '', confirm: '', school: '', dept: '', role: '' });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value, ...(k === 'school' ? { dept: '' } : {}) }));
  const mismatch = f.confirm !== '' && f.confirm !== f.password;
  const submit = (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return;
    setBusy(true);
    setPending({ ...f, role: f.role.toLowerCase() });
    setTimeout(() => nav('/verify'), 700);
  };
  const field = (k, label, props = {}) => (
    <label>{label}<input value={f[k]} onChange={set(k)} required={k !== 'middle'} {...props} /></label>
  );
  return (
    <Card title="Create an account">
      <form onSubmit={submit}>
        {field('email', 'Email', { type: 'email', placeholder: '1234.5678@students.mnu.ac.ke' })}
        {field('first', 'First name')}
        {field('middle', 'Middle name (optional)')}
        {field('surname', 'Surname')}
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
        <label>Role
          <select value={f.role} onChange={set('role')} required>
            <option value="">Select role</option>
            {['Student', 'Staff', 'Admin'].map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <button className="w" disabled={busy || mismatch}>{busy ? 'Registering…' : 'Register'}</button>
      </form>
      <p className="muted center">Already have an account? <Link to="/login">Login</Link></p>
    </Card>
  );
}

export function Verify() {
  const { pending, setPending, setUser, notify, toast } = useStore();
  const nav = useNavigate();
  const [code, setCode] = useState('');
  if (!pending) return <Navigate to="/register" replace />;
  const submit = (e) => {
    e.preventDefault();
    setUser({ name: pending.username, first: pending.first, role: pending.role });
    setPending(null);
    notify('Welcome', 'Your account is verified.');
    toast('Email verified');
    nav('/dashboard');
  };
  return (
    <Card title="Verify your email" sub={`Enter the 6-digit code sent to ${pending.email}. Demo: any 6 digits.`}>
      <form onSubmit={submit}>
        <input className="code" inputMode="numeric" maxLength={6} pattern="\d{6}" placeholder="000000" required aria-label="Verification code"
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
        <button className="w">Verify</button>
      </form>
      <p className="muted">Didn’t get it? <button className="ghost sm" onClick={() => toast('New code sent')}>Resend code</button></p>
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
