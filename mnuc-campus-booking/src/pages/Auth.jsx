
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiRequest, useStore } from '../store.jsx';

const Card = ({ title, sub, children }) => (
  <div className="auth card">
    <span className="crest lg">M</span>
    <h1>{title}</h1>
    {sub && <p className="muted">{sub}</p>}
    {children}
  </div>
);

export function Login() {
  // Added token and toast setters so successful backend login
  // can establish a real authenticated session in the frontend.
  const { setUser, setToken, toast } = useStore();

  const nav = useNavigate();
  const [u, setU] = useState('');
  const [p, setP] = useState('');

  // Added loading and error states to handle API requests properly
  // and give users feedback when login fails.
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();

    setError('');
    setBusy(true);

    try {
      // Replaced the old demo-only login with a real request to
      // the backend authentication endpoint.
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: u.trim(),
          password: p,
        }),
      });

      // Save the JWT so protected backend endpoints can authenticate
      // future requests, such as loading campus resources.
      setToken(data.token);

      // The database returns roles such as "Admin" and "User".
      // Normalize the role because existing frontend checks use lowercase.
      setUser({
        name: `${data.user.f_name} ${data.user.l_name}`.trim(),
        first: data.user.f_name,
        username: data.user.username,
        email: data.user.email,
        role: String(data.user.role || 'student').toLowerCase(),
      });

      toast('Login successful');
      nav('/dashboard');
    } catch (err) {
      // Display the backend's error message instead of silently
      // navigating to the dashboard when authentication fails.
      setError(err.message || 'Unable to log in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="MNUC Campus Booking Platform"
      sub="Sign in to book campus resources."
    >
      <form onSubmit={submit}>
        <label>
          Username
          <input
            value={u}
            onChange={(e) => setU(e.target.value)}
            placeholder="Admission Number"
            autoComplete="username"
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={p}
            onChange={(e) => setP(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {/* Added an inline error message for failed backend login requests. */}
        {error && (
          <p className="field-err" role="alert">
            {error}
          </p>
        )}

        <div className="right">
          <Link to="/forgot-password">Forgot password?</Link>
        </div>

        {/* Disable the button during authentication to prevent duplicate requests. */}
        <button className="w" disabled={busy}>
          {busy ? 'Signing in…' : 'Login'}
        </button>
      </form>

      <p className="muted center">
        Don’t have an account? <Link to="/register">Create an account</Link>
      </p>

      {/* Removed the old demo-admin instruction because login now checks
          real accounts stored in the backend database. */}
      <p className="muted">
        Sign in using your registered MNU account.
      </p>
    </Card>
  );
}

export function Register() {
  const { setPending } = useStore();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);

  const [f, setF] = useState({
    email: '',
    first: '',
    middle: '',
    surname: '',
    username: '',
    password: '',
    confirm: '',
    school: '',
    dept: '',
    role: '',
  });

  const set = (k) => (e) =>
    setF((s) => ({
      ...s,
      [k]: e.target.value,
      ...(k === 'school' ? { dept: '' } : {}),
    }));

  const mismatch = f.confirm !== '' && f.confirm !== f.password;

  const submit = (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return;

    setBusy(true);
    setPending({ ...f, role: f.role.toLowerCase() });
    setTimeout(() => nav('/verify'), 700);
  };

  const field = (k, label, props = {}) => (
    <label>
      {label}
      <input
        value={f[k]}
        onChange={set(k)}
        required={k !== 'middle'}
        {...props}
      />
    </label>
  );

  return (
    <Card title="Create an account">
      <form onSubmit={submit}>
        {field('email', 'Email', {
          type: 'email',
          placeholder: '1234.5678@students.mnu.ac.ke',
        })}

        {field('first', 'First name')}
        {field('middle', 'Middle name (optional)')}
        {field('surname', 'Surname')}

        {field('username', 'Username', {
          placeholder: 'Admission Number',
        })}

        {field('password', 'Password', {
          type: 'password',
          minLength: 8,
          autoComplete: 'new-password',
        })}

        {field('confirm', 'Confirm password', {
          type: 'password',
          autoComplete: 'new-password',
          'aria-invalid': mismatch,
        })}

        {mismatch && (
          <p className="field-err" role="alert">
            Passwords don’t match.
          </p>
        )}

        <label>
          School
          <select value={f.school} onChange={set('school')} required>
            <option value="">Select school</option>
            {['SPAS', 'SBEH', 'SHS'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>

        {f.school === 'SPAS' && (
          <label>
            Department
            <select value={f.dept} onChange={set('dept')} required>
              <option value="">Select department</option>
              <option>DCIT</option>
              <option>DEHES</option>
            </select>
          </label>
        )}

        <label>
          Role
          <select value={f.role} onChange={set('role')} required>
            <option value="">Select role</option>
            {['Student', 'Staff', 'Admin'].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>

        <button className="w" disabled={busy || mismatch}>
          {busy ? 'Registering…' : 'Register'}
        </button>
      </form>

      <p className="muted center">
        Already have an account? <Link to="/login">Login</Link>
      </p>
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

    setUser({
      name: pending.username,
      first: pending.first,
      role: pending.role,
    });

    setPending(null);
    notify('Welcome', 'Your account is verified.');
    toast('Email verified');
    nav('/dashboard');
  };

  return (
    <Card
      title="Verify your email"
      sub={`Enter the 6-digit code sent to ${pending.email}. Demo: any 6 digits.`}
    >
      <form onSubmit={submit}>
        <input
          className="code"
          inputMode="numeric"
          maxLength={6}
          pattern="\d{6}"
          placeholder="000000"
          required
          aria-label="Verification code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        />

        <button className="w">Verify</button>
      </form>

      <p className="muted">
        Didn’t get it?{' '}
        <button
          className="ghost sm"
          onClick={() => toast('New code sent')}
        >
          Resend code
        </button>
      </p>
    </Card>
  );
}

export function Forgot() {
  const [sent, setSent] = useState(false);

  return (
    <Card
      title="Reset password"
      sub="Enter your email and we’ll send a reset link."
    >
      {sent ? (
        <p className="msg info">
          If an account exists for that email, a reset link has been sent.
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <label>
            Email
            <input
              type="email"
              placeholder="1234.5678@students.mnu.ac.ke"
              required
            />
          </label>

          <button className="w">Request password reset</button>
        </form>
      )}

      <p>
        <Link to="/login">Back to login</Link>
      </p>
    </Card>
  );
}
