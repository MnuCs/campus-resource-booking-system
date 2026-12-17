import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TODAY, api, isUp, useStore, toCampusISO, CAMPUS_TZ } from '../store.jsx';
import { Chips, ErrorState, Modal, Pill, Skel, useLoad } from '../components/ui.jsx';

export function Book() {
  const { resources, bookings, setBookings, user, notify } = useStore();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ rid: sp.get('resource') || '', date: TODAY, s: '09:00', e: '10:00', purpose: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const r = resources.find((x) => x.id === +f.rid);

  let msg, ok = false;
  if (!r) msg = 'Select a resource to check availability.';
  else if (r.st !== 'Available') msg = `✕ ${r.name} is ${r.st.toLowerCase()} and can’t be booked.`;
  else if (f.e <= f.s) msg = '✕ End time must be after start time.';
  else {
    const c = bookings.filter((x) => x.rid === r.id && x.date === f.date && ['Pending', 'Approved'].includes(x.status) && f.s < x.e && f.e > x.s);
    if (c.length) msg = `✕ Conflicts with existing booking: ${c.map((x) => `${x.s}–${x.e}`).join(', ')}. Choose another time.`;
    else { msg = '✓ Available for this slot.'; ok = true; }
  }

  const submit = (e) => {
    e.preventDefault();
    setBusy(true);
    const b = {
      id: Date.now(), rid: r.id, user: user.first, role: user.role,
      date: f.date, s: f.s, e: f.e,
      start: toCampusISO(f.date, f.s),
      end: toCampusISO(f.date, f.e),
      timezone: CAMPUS_TZ,
      purpose: f.purpose, status: 'Pending', mine: true,
    };
    api(() => b, 800).then(() => {
      setBookings((bs) => [b, ...bs]);
      notify('Booking requested', `${r.name} is awaiting approval.`);
      setBusy(false);
      setDone(r.name);
    });
  };

  return (
    <>
      <h1>Request a booking</h1>
      <div className="card narrow">
        <form onSubmit={submit}>
          <label>Resource
            <select value={f.rid} onChange={set('rid')} required>
              <option value="">Select a room, lab, equipment or facility</option>
              {resources.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.cat})</option>)}
            </select>
          </label>
          <label>Date<input type="date" min={TODAY} value={f.date} onChange={set('date')} required /></label>
          <div className="row">
            <label className="flex">Start time (EAT)<input type="time" value={f.s} onChange={set('s')} required /></label>
            <label className="flex">End time (EAT)<input type="time" value={f.e} onChange={set('e')} required /></label>
          </div>
          <label>Purpose / notes<textarea rows={3} value={f.purpose} onChange={set('purpose')} required /></label>
          <div className={`msg ${ok ? 'ok' : 'info'}`} aria-live="polite">{msg}</div>
          <button className="w" disabled={!ok || busy}>{busy ? 'Requesting…' : 'Request Booking'}</button>
        </form>
      </div>
      {done && (
        <Modal title="✓ Booking requested" onClose={() => setDone(null)}>
          <p>Your request for {done} is pending admin approval. You’ll get a notification once it’s reviewed.</p>
          <div className="row">
            <button onClick={() => nav('/my-bookings')}>View my bookings</button>
            <button className="ghost" onClick={() => { setDone(null); setF((x) => ({ ...x, purpose: '' })); }}>Book another</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function MyBookings() {
  const { bookings, updateBooking, resName, toast } = useStore();
  const [tab, setTab] = useState('My Bookings');
  const [cancel, setCancel] = useState(null);
  const up = tab === 'My Bookings';
  const [load, retry] = useLoad(() => bookings.filter((b) => b.mine && isUp(b) === up), [bookings, up]);
  return (
    <>
      <h1>My Bookings</h1>
      <Chips options={['My Bookings', 'Booking History']} value={tab} onChange={setTab} />
      <div className="list">
        {load.loading ? <Skel h={72} />
          : load.error ? <ErrorState what="bookings" retry={retry} />
          : load.data.length ? load.data.map((b) => (
            <div key={b.id} className="card row sb">
              <div>
                <b>{resName(b.rid)}</b>
                <div className="muted">{b.date}, {b.s}–{b.e} EAT</div>
                {b.reason && <div className="muted">Reason: {b.reason}</div>}
              </div>
              <div className="row"><Pill s={b.status} />{up && <button className="ghost" onClick={() => setCancel(b)}>Cancel Booking</button>}</div>
            </div>))
          : <p className="muted">{up ? 'No upcoming bookings. Request one from the Book page.' : 'No past bookings yet.'}</p>}
      </div>
      {cancel && (
        <Modal title="Cancel booking?" onClose={() => setCancel(null)}>
          <p>This releases the slot for others.</p>
          <div className="row">
            <button className="danger" onClick={() => { updateBooking(cancel.id, { status: 'Cancelled' }); setCancel(null); toast('Booking cancelled'); }}>Cancel booking</button>
            <button className="ghost" onClick={() => setCancel(null)}>Keep booking</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Approvals() {
  const { bookings, updateBooking, resName, toast } = useStore();
  const [filter, setFilter] = useState('Pending');
  const [rej, setRej] = useState(null);
  const [reason, setReason] = useState('');
  const list = bookings.filter((b) => filter === 'All' || b.status === filter || (filter === 'Approved' && b.status === 'Completed'));
  return (
    <>
      <h1>Booking approvals</h1>
      <Chips options={['Pending', 'Approved', 'Rejected', 'All']} value={filter} onChange={setFilter} />
      <div className="card scroll flush">
        {list.length ? (
          <table>
            <thead><tr><th>Requester</th><th>Resource</th><th>Date &amp; time</th><th>Purpose</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id}>
                  <td>{b.user}<div className="muted">{b.role}</div></td>
                  <td>{resName(b.rid)}</td>
                  <td>{b.date}<div className="muted">{b.s}–{b.e} EAT</div></td>
                  <td>{b.purpose}</td>
                  <td><Pill s={b.status} /></td>
                  <td>{b.status === 'Pending' && (
                    <div className="row nowrap">
                      <button onClick={() => { updateBooking(b.id, { status: 'Approved' }); toast('Booking approved'); }}>Approve</button>
                      <button className="ghost" onClick={() => { setRej(b); setReason(''); }}>Reject</button>
                    </div>)}
                  </td>
                </tr>))}
            </tbody>
          </table>
        ) : <p className="muted pad">No requests in this view.</p>}
      </div>
      {rej && (
        <Modal title="Reject booking" onClose={() => setRej(null)}>
          <label>Reason (optional)<textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
          <div className="row mt">
            <button className="danger" onClick={() => { updateBooking(rej.id, { status: 'Rejected', reason }); setRej(null); toast('Booking rejected'); }}>Reject booking</button>
            <button className="ghost" onClick={() => setRej(null)}>Cancel</button>
          </div>
        </Modal>
      )}
    </>
  );
}
