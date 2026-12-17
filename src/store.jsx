import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export const CAMPUS_TZ = 'Africa/Nairobi';
export const CAMPUS_OFFSET = '+03:00';

// Date string (YYYY-MM-DD) in campus time, offset by o days
export const iso = (o) =>
  new Date(Date.now() + o * 864e5).toLocaleDateString('en-CA', { timeZone: CAMPUS_TZ });

// "2026-12-10" + "09:00" -> "2026-12-10T09:00:00+03:00"
export const toCampusISO = (date, time) => `${date}T${time}:00${CAMPUS_OFFSET}`;

// Formats a backend timestamp in campus time, e.g. "10 Dec 2026, 09:00 EAT"
export const fmtCampus = (value) =>
  new Date(value).toLocaleString('en-KE', {
    timeZone: CAMPUS_TZ, day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }) + ' EAT';

export const TODAY = iso(0);
export const ICON = { Rooms: '🏫', Sports: '⚽', Equipments: '🎥', Vehicles: '🚐' };
export const isUp = (b) => b.date >= TODAY && ['Pending', 'Approved'].includes(b.status);
export const rel = (at) => {
  const m = ((Date.now() - at) / 6e4) | 0;
  return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${(m / 60) | 0}h ago` : `${(m / 1440) | 0}d ago`;
};

// Mock API — replace with real fetch() calls to your backend.
export const api = (fn, ms = 500, failRate = 0) =>
  new Promise((ok, no) => setTimeout(() => (Math.random() < failRate ? no(new Error('Request failed')) : ok(fn())), ms));

const RESOURCES = [
  [1, 'Lecture Hall A1', 'Rooms', 'Available', 'Capacity: 120 seats', 'Main Academic Block, Level 1', 'Tiered hall with projector and PA system.'],
  [2, 'Computer Lab DCIT-2', 'Rooms', 'Available', 'Capacity: 40 PCs', 'SPAS Building, Room 204', 'Networked lab for practicals.'],
  [3, 'Football Pitch', 'Sports', 'Available', 'Field: natural grass, full size', 'Sports Complex', 'Floodlit pitch for matches and training.'],
  [4, 'Basketball Court', 'Sports', 'Maintenance', 'Court: outdoor hard court', 'Sports Complex', 'Resurfacing in progress.'],
  [5, 'Epson Projector EB-X49', 'Equipments', 'Available', 'Model EB-X49, condition good', 'AV Store, Library', 'Portable projector with HDMI.'],
  [6, 'Canon DSLR Kit', 'Equipments', 'Unavailable', 'Model EOS 90D, condition fair', 'Media Office', 'Camera with 18–135mm lens.'],
  [7, 'University Bus', 'Vehicles', 'Available', '51 seats, plate KCK 123A', 'Pickup: Main Gate', 'Bus for field trips and events.'],
  [8, 'Staff Van', 'Vehicles', 'Available', '14 seats, plate KDA 456B', 'Pickup: Transport Yard', 'Van for small group travel.'],
].map(([id, name, cat, st, spec, loc, desc]) => ({ id, name, cat, st, spec, loc, desc, img: '' }));

function seedBookings() {
  let seed = 7;
  const rnd = (n) => ((seed = (seed * 9301 + 49297) % 233280) / 233280 * n) | 0;
  const pad = (n) => String(n).padStart(2, '0');
  const people = ['Jane Wanjiru', 'Brian Otieno', 'Mercy Achieng', 'Kevin Mutua', 'Faith Njeri'];
  return Array.from({ length: 80 }, (_, i) => {
    const o = rnd(38) - 30, h = 8 + rnd(8);
    return {
      id: i + 1, rid: 1 + rnd(8), user: people[rnd(5)], role: rnd(4) ? 'Student' : 'Staff',
      date: iso(o), s: `${pad(h)}:00`, e: `${pad(h + 1 + rnd(2))}:00`,
      purpose: ['Class session', 'Club meeting', 'Training', 'Field trip', 'Presentation'][rnd(5)],
      status: o < 0 ? ['Completed', 'Completed', 'Approved', 'Rejected', 'Cancelled'][rnd(5)] : ['Pending', 'Pending', 'Approved'][rnd(3)],
      mine: i % 6 === 0,
    };
  });
}

const NOTES = [
  ['Booking approved', 'Your Lecture Hall A1 booking was approved.', 12, 0],
  ['New request', 'Brian Otieno requested the Football Pitch.', 95, 0],
  ['Reminder', 'Computer Lab DCIT-2 booking starts tomorrow.', 180, 0],
  ['Booking rejected', 'Staff Van: date unavailable.', 1500, 1],
  ['Welcome', 'Your account is verified.', 4000, 1],
].map(([t, m, a, r], i) => ({ id: i + 1, t, m, at: Date.now() - a * 6e4, r: !!r }));

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [pending, setPending] = useState(null);
  const [resources, setResources] = useState(RESOURCES);
  const [bookings, setBookings] = useState(seedBookings);
  const [notes, setNotes] = useState(NOTES);
  const [toastMsg, setToastMsg] = useState('');

  // api.js fires this when the backend rejects the token (401)
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const toast = useCallback((m) => { setToastMsg(m); setTimeout(() => setToastMsg(''), 2500); }, []);
  const notify = (t, m) => setNotes((n) => [{ id: Date.now(), t, m, at: Date.now(), r: false }, ...n]);
  const resName = (id) => resources.find((r) => r.id === id)?.name ?? 'Removed resource';
  const updateBooking = (id, patch) => setBookings((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  return (
    <Ctx.Provider value={{ user, setUser, pending, setPending, resources, setResources, bookings, setBookings, notes, setNotes, toast, notify, resName, updateBooking }}>
      {children}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </Ctx.Provider>
  );
}
export const useStore = () => useContext(Ctx);
