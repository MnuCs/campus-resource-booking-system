
import { createContext, useCallback, useContext, useState } from 'react';

// Backend API address. This can be overridden using the frontend .env file.
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api';

// Makes HTTP requests to the Express backend.
// The token is included when accessing protected endpoints.
export async function apiRequest(path, options = {}) {
  const { token, headers: customHeaders, ...requestOptions } = options;

  const headers = new Headers(customHeaders || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // JSON requests need a content type; FormData requests set theirs automatically.
  if (
    requestOptions.body &&
    !(requestOptions.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...requestOptions,
    headers,
  });

  // Handle responses that do not contain a body.
  const data =
    response.status === 204
      ? null
      : await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }

  return data;
}

export const iso = (o) => {
  const t = new Date();
  t.setDate(t.getDate() + o);
  return t.toISOString().slice(0, 10);
};

export const TODAY = iso(0);

export const ICON = {
  Rooms: '🏫',
  Sports: '⚽',
  Equipments: '🎥',
  Vehicles: '🚐',
};

export const isUp = (b) =>
  b.date >= TODAY && ['Pending', 'Approved'].includes(b.status);

export const rel = (at) => {
  const m = ((Date.now() - at) / 6e4) | 0;

  return m < 1
    ? 'just now'
    : m < 60
      ? `${m}m ago`
      : m < 1440
        ? `${(m / 60) | 0}h ago`
        : `${(m / 1440) | 0}d ago`;
};

// Existing mock API retained for features that are not connected to the backend yet.
export const api = (fn, ms = 500, failRate = 0) =>
  new Promise((ok, no) =>
    setTimeout(
      () =>
        Math.random() < failRate
          ? no(new Error('Request failed'))
          : ok(fn()),
      ms
    )
  );

// Existing sample resources retained for the parts of the application
// that still depend on mock data.
const RESOURCES = [
  [1, 'Lecture Hall A1', 'Rooms', 'Available', 'Capacity: 120 seats', 'Main Academic Block, Level 1', 'Tiered hall with projector and PA system.'],
  [2, 'Computer Lab DCIT-2', 'Rooms', 'Available', 'Capacity: 40 PCs', 'SPAS Building, Room 204', 'Networked lab for practicals.'],
  [3, 'Football Pitch', 'Sports', 'Available', 'Field: natural grass, full size', 'Sports Complex', 'Floodlit pitch for matches and training.'],
  [4, 'Basketball Court', 'Sports', 'Maintenance', 'Court: outdoor hard court', 'Sports Complex', 'Resurfacing in progress.'],
  [5, 'Epson Projector EB-X49', 'Equipments', 'Available', 'Model EB-X49, condition good', 'AV Store, Library', 'Portable projector with HDMI.'],
  [6, 'Canon DSLR Kit', 'Equipments', 'Unavailable', 'Model EOS 90D, condition fair', 'Media Office', 'Camera with 18–135mm lens.'],
  [7, 'University Bus', 'Vehicles', 'Available', '51 seats, plate KCK 123A', 'Pickup: Main Gate', 'Bus for field trips and events.'],
  [8, 'Staff Van', 'Vehicles', 'Available', '14 seats, plate KDA 456B', 'Pickup: Transport Yard', 'Van for small group travel.'],
].map(([id, name, cat, st, spec, loc, desc]) => ({
  id,
  name,
  cat,
  st,
  spec,
  loc,
  desc,
  img: '',
}));

// Existing sample booking data is unchanged.
function seedBookings() {
  let seed = 7;

  const rnd = (n) =>
    (((seed = (seed * 9301 + 49297) % 233280) / 233280) * n) | 0;

  const pad = (n) => String(n).padStart(2, '0');

  const people = [
    'Jane Wanjiru',
    'Brian Otieno',
    'Mercy Achieng',
    'Kevin Mutua',
    'Faith Njeri',
  ];

  return Array.from({ length: 80 }, (_, i) => {
    const o = rnd(38) - 30;
    const h = 8 + rnd(8);

    return {
      id: i + 1,
      rid: 1 + rnd(8),
      user: people[rnd(5)],
      role: rnd(4) ? 'Student' : 'Staff',
      date: iso(o),
      s: `${pad(h)}:00`,
      e: `${pad(h + 1 + rnd(2))}:00`,
      purpose: [
        'Class session',
        'Club meeting',
        'Training',
        'Field trip',
        'Presentation',
      ][rnd(5)],
      status:
        o < 0
          ? ['Completed', 'Completed', 'Approved', 'Rejected', 'Cancelled'][rnd(5)]
          : ['Pending', 'Pending', 'Approved'][rnd(3)],
      mine: i % 6 === 0,
    };
  });
}

// Existing sample notifications are unchanged.
const NOTES = [
  ['Booking approved', 'Your Lecture Hall A1 booking was approved.', 12, 0],
  ['New request', 'Brian Otieno requested the Football Pitch.', 95, 0],
  ['Reminder', 'Computer Lab DCIT-2 booking starts tomorrow.', 180, 0],
  ['Booking rejected', 'Staff Van: date unavailable.', 1500, 1],
  ['Welcome', 'Your account is verified.', 4000, 1],
].map(([t, m, a, r], i) => ({
  id: i + 1,
  t,
  m,
  at: Date.now() - a * 6e4,
  r: !!r,
}));

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);

  // Stores the JWT returned by the backend after successful login.
  // It is kept in React state rather than committed to the repository.
  const [token, setToken] = useState(null);

  const [pending, setPending] = useState(null);
  const [resources, setResources] = useState(RESOURCES);
  const [bookings, setBookings] = useState(seedBookings);
  const [notes, setNotes] = useState(NOTES);
  const [toastMsg, setToastMsg] = useState('');

  // Clears the current session when the user logs out.
  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    setPending(null);
  }, []);

  const toast = useCallback((m) => {
    setToastMsg(m);
    setTimeout(() => setToastMsg(''), 2500);
  }, []);

  const notify = (t, m) =>
    setNotes((n) => [
      { id: Date.now(), t, m, at: Date.now(), r: false },
      ...n,
    ]);

  const resName = (id) =>
    resources.find((r) => r.id === id)?.name ?? 'Removed resource';

  const updateBooking = (id, patch) =>
    setBookings((bs) =>
      bs.map((b) => (b.id === id ? { ...b, ...patch } : b))
    );

  return (
    <Ctx.Provider
      value={{
        user,
        setUser,
        token,
        setToken,
        logout,
        pending,
        setPending,
        resources,
        setResources,
        bookings,
        setBookings,
        notes,
        setNotes,
        toast,
        notify,
        resName,
        updateBooking,
      }}
    >
      {children}

      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}
    </Ctx.Provider>
  );
}

export const useStore = () => useContext(Ctx);
