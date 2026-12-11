import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { isUp, useStore } from './store.jsx';
import TopBar from './components/TopBar.jsx';
import { Forgot, Login, Register, Verify } from './pages/Auth.jsx';
import Resources from './pages/Resources.jsx';
import { Approvals, Book, MyBookings } from './pages/Bookings.jsx';
import Reports from './pages/Reports.jsx';

function Dashboard() {
  const { user, bookings } = useStore();
  const admin = user.role === 'admin';
  const tiles = [
    ['/resources', 'Browse resources', 'Rooms, labs, sports and vehicles'],
    ['/book', 'Request a booking', 'Check availability and submit'],
    ['/my-bookings', `My bookings (${bookings.filter((b) => b.mine && isUp(b)).length} upcoming)`, 'Track and cancel requests'],
    ...(admin ? [
      ['/approvals', `Approvals (${bookings.filter((b) => b.status === 'Pending').length} pending)`, 'Review requests'],
      ['/reports', 'Reports', 'Usage and trends'],
    ] : []),
  ];
  return (
    <>
      <h1>Welcome, {user.first}</h1>
      <div className="grid">
        {tiles.map(([to, t, d]) => (
          <Link key={to} to={to} className="card tile"><b>{t}</b><div className="muted">{d}</div></Link>
        ))}
      </div>
    </>
  );
}

export default function App() {
  const { user } = useStore();
  if (!user) {
    return (
      <main className="auth-bg">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/forgot-password" element={<Forgot />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </main>
    );
  }
  const admin = user.role === 'admin';
  return (
    <>
      <TopBar />
      <main className="wrap">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/book" element={<Book />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          {admin && <Route path="/approvals" element={<Approvals />} />}
          {admin && <Route path="/reports" element={<Reports />} />}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </>
  );
}
