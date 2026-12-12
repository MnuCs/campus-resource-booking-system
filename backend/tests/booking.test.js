const request = require('supertest');
const jwt = require('jsonwebtoken');
const pool = require('../src/config/db');
const notifyBooking = require('../src/utils/notify');

jest.mock('../src/utils/sendEmail', () => jest.fn().mockResolvedValue()); // never send real emails

const app = require('../server');

const REVIEW = (id) => `/api/bookings/${id}/review`;  // change if bookingRoute.js uses another path (e.g. /status)
const sign = (username, role) =>
  jwt.sign({ username, role }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
const ADMIN = sign('admin01', 'Admin');
const OWNER = sign('student01', 'User');
const OTHER = sign('student02', 'User');
const auth = (t) => ({ Authorization: `Bearer ${t}` });

const slot = (days, hour = 6) => {                    // a 2 hour slot in the future
  const s = new Date();
  s.setUTCDate(s.getUTCDate() + days);
  s.setUTCHours(hour, 0, 0, 0);
  return { start_time: s.toISOString(), end_time: new Date(s.getTime() + 2 * 3600 * 1000).toISOString() };
};
const create = (who, days = 5, hour = 6) =>
  request(app).post('/api/bookings').set(auth(who))
    .send({ resource_id: 1, purpose: 'Test booking', ...slot(days, hour) });

async function hasNotification(bookingId, type) {      // notifications are saved in the background, so wait briefly
  for (let i = 0; i < 20; i++) {
    const r = await pool.query(
      'SELECT 1 FROM notifications WHERE booking_id = $1 AND message_type = $2', [bookingId, type]);
    if (r.rows.length) return true;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  return false;
}

beforeAll(async () => {
  await pool.query('TRUNCATE notifications, bookings, password_resets, resources, users RESTART IDENTITY CASCADE');
  await pool.query(
    `INSERT INTO users (username, email, full_name, user_role, password_hash) VALUES
     ('admin01',   'admin01@mnu.ac.ke',           'Admin One',   'Admin', 'x'),
     ('student01', '1111.0001@students.mnu.ac.ke', 'Student One', 'User',  'x'),
     ('student02', '1111.0002@students.mnu.ac.ke', 'Student Two', 'User',  'x')`);
  await pool.query(
    `INSERT INTO resources (resource_name, resource_type, resource_description, resource_location, resource_capacity)
     VALUES ('Test Room', 'room', 'Room for tests', 'Block A', 30)`);
});
afterEach(async () => {
  await notifyBooking.idle();
  await pool.query('TRUNCATE notifications, bookings RESTART IDENTITY CASCADE');
});
afterAll(() => pool.end());

describe('creating bookings', () => {
  test('creates a Pending booking and a "received" notification', async () => {
    const res = await create(OWNER);
    expect(res.status).toBe(201);
    expect(res.body.booking_status).toBe('Pending');
    expect(await hasNotification(res.body.booking_id, 'system')).toBe(true);
  });

  test('an overlapping booking is blocked by the database', async () => {
    await create(OWNER);
    const res = await create(OTHER);                   // same resource, same time
    expect(res.status).toBe(409);
  });

  test('requires a login', async () => {
    const res = await request(app).get('/api/bookings/my');
    expect(res.status).toBe(401);
  });
});

describe('listing my bookings', () => {
  test('works with and without the status filter', async () => {
    await create(OWNER);
    const all = await request(app).get('/api/bookings/my').set(auth(OWNER));
    expect(all.status).toBe(200);
    expect(all.body).toHaveLength(1);
    const pending = await request(app).get('/api/bookings/my?status=Pending').set(auth(OWNER));
    expect(pending.status).toBe(200);
    expect(pending.body).toHaveLength(1);
    const approved = await request(app).get('/api/bookings/my?status=Approved').set(auth(OWNER));
    expect(approved.status).toBe(200);
    expect(approved.body).toHaveLength(0);
  });
});

describe('cancelling', () => {
  test('owner cancels a Pending booking and a "cancelled" notification is created', async () => {
    const { body } = await create(OWNER);
    const res = await request(app).patch(`/api/bookings/${body.booking_id}/cancel`).set(auth(OWNER));
    expect(res.status).toBe(200);
    expect(res.body.booking_status).toBe('Cancelled');
    expect(await hasNotification(body.booking_id, 'booking_cancelled')).toBe(true);
  });

  test('owner cancels an Approved booking', async () => {
    const { body } = await create(OWNER);
    await request(app).patch(REVIEW(body.booking_id)).set(auth(ADMIN)).send({ status: 'Approved' });
    const res = await request(app).patch(`/api/bookings/${body.booking_id}/cancel`).set(auth(OWNER));
    expect(res.status).toBe(200);
    expect(res.body.booking_status).toBe('Cancelled');
  });

  test("another user cannot cancel someone else's booking", async () => {
    const { body } = await create(OWNER);
    const res = await request(app).patch(`/api/bookings/${body.booking_id}/cancel`).set(auth(OTHER));
    expect(res.status).toBe(403);
  });

  test("an admin can cancel any user's booking", async () => {
    const { body } = await create(OWNER);
    const res = await request(app).patch(`/api/bookings/${body.booking_id}/cancel`).set(auth(ADMIN));
    expect(res.status).toBe(200);
  });
});

describe('approving and rejecting', () => {
  test('admin approves a Pending booking and an "approved" notification is created', async () => {
    const { body } = await create(OWNER);
    const res = await request(app).patch(REVIEW(body.booking_id)).set(auth(ADMIN))
      .send({ status: 'Approved', admin_comment: 'Enjoy' });
    expect(res.status).toBe(200);
    expect(res.body.booking_status).toBe('Approved');
    expect(await hasNotification(body.booking_id, 'booking_approved')).toBe(true);
  });

  test('admin rejects a Pending booking and a "rejected" notification is created', async () => {
    const { body } = await create(OWNER);
    const res = await request(app).patch(REVIEW(body.booking_id)).set(auth(ADMIN))
      .send({ status: 'Rejected', admin_comment: 'Room under repair' });
    expect(res.status).toBe(200);
    expect(res.body.booking_status).toBe('Rejected');
    expect(await hasNotification(body.booking_id, 'booking_rejected')).toBe(true);
  });

  test('a booking cannot be reviewed twice', async () => {
    const { body } = await create(OWNER);
    await request(app).patch(REVIEW(body.booking_id)).set(auth(ADMIN)).send({ status: 'Approved' });
    const again = await request(app).patch(REVIEW(body.booking_id)).set(auth(ADMIN))
      .send({ status: 'Rejected', admin_comment: 'Changed my mind' });
    expect(again.status).toBeGreaterThanOrEqual(400);
    const row = await pool.query('SELECT booking_status FROM bookings WHERE booking_id = $1', [body.booking_id]);
    expect(row.rows[0].booking_status).toBe('Approved');   // unchanged
  });

  test('a normal user cannot review bookings', async () => {
    const { body } = await create(OWNER);
    const res = await request(app).patch(REVIEW(body.booking_id)).set(auth(OWNER)).send({ status: 'Approved' });
    expect(res.status).toBe(403);
  });
});