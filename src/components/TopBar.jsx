import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { api, rel, useStore } from '../store.jsx';
import { isAdmin, logout } from '../api.js';
import { ErrorState, Skel } from './ui.jsx';

export default function TopBar() {
  const { user, setUser, notes, setNotes } = useStore();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('loading');
  const ref = useRef(null);
  const unread = notes.filter((n) => !n.r).length;

  const load = () => { setStatus('loading'); api(() => 1, 500, 0.15).then(() => setStatus('ok')).catch(() => setStatus('error')); };
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, []);

  const links = [['/dashboard', 'Dashboard'], ['/resources', 'Resources'], ['/book', 'Book'], ['/my-bookings', 'My Bookings'],
    ...(isAdmin(user) ? [['/approvals', 'Approvals'], ['/reports', 'Reports']] : [])];
  const markRead = (id) => setNotes((ns) => ns.map((n) => (id == null || n.id === id ? { ...n, r: true } : n)));

  return (
    <header className="top">
      <b className="brand"><span className="crest">M</span><span className="brand-name">MNUC Booking</span></b>
      <nav>{links.map(([to, l]) => <NavLink key={to} to={to}>{l}</NavLink>)}</nav>
      <div className="bellw" ref={ref}>
        <button className="bell" aria-label={`Notifications, ${unread} unread`} onClick={() => { if (!open) load(); setOpen(!open); }}>
          🔔{unread > 0 && <span className="badge">{unread}</span>}
        </button>
        {open && (
          <div className="np">
            <div className="row sb np-head">
              <b>Notifications</b>
              {status === 'ok' && notes.length > 0 && <button className="ghost sm" onClick={() => markRead()}>Mark all as read</button>}
            </div>
            {status === 'loading' && <Skel h={58} />}
            {status === 'error' && <div className="pad"><ErrorState what="notifications" retry={load} /></div>}
            {status === 'ok' && (notes.length
              ? [...notes].sort((a, b) => b.at - a.at).map((n) => (
                <div key={n.id} className={`nt ${n.r ? '' : 'un'}`} onClick={() => markRead(n.id)}>
                  <b>{n.t}</b><div>{n.m}</div><div className="muted">{rel(n.at)}</div>
                </div>))
              : <p className="muted pad">No notifications yet</p>)}
          </div>
        )}
      </div>
      <button className="ghost" onClick={() => { logout(); setUser(null); nav('/login'); }}>Log out</button>
    </header>
  );
}
