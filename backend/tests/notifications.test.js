const request = require('supertest');
const pool = require('../src/config/db');
const jwt = require('jsonwebtoken');

jest.mock('../src/utils/sendEmail', () => jest.fn().mockResolvedValue());

const app = require('../server');
const tokenFor = (username) => jwt.sign({ username, role: 'User' }, process.env.JWT_SECRET, { algorithm: 'HS256' });
const auth = (username) => ({ Authorization: `Bearer ${tokenFor(username)}` });

beforeAll(async () => {
  await pool.query('TRUNCATE notifications, bookings, password_resets, resources, users RESTART IDENTITY CASCADE');
  await pool.query(
    `INSERT INTO users (username, email, full_name, user_role, password_hash) VALUES
     ('student01', 'student01@mnu.ac.ke', 'Student One', 'User', 'x'),
     ('student02', 'student02@mnu.ac.ke', 'Student Two', 'User', 'x')`
  );
  await pool.query(
    `INSERT INTO notifications (user_id, message_type, title, message_content, is_read, created_at) VALUES
     ('student01', 'system', 'First', 'First message', TRUE, NOW() - INTERVAL '3 minutes'),
     ('student01', 'system', 'Second', 'Second message', FALSE, NOW() - INTERVAL '2 minutes'),
     ('student01', 'system', 'Third', 'Third message', FALSE, NOW() - INTERVAL '1 minute'),
     ('student02', 'system', 'Other user', 'Private message', FALSE, NOW())`
  );
});
afterAll(() => pool.end());

describe('listing notifications', () => {
  test('returns only the current user notifications with a consistent row shape', async () => {
    const response = await request(app).get('/api/notifications').set(auth('student01'));
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(3);
    expect(response.body.every((notification) => notification.user_id === 'student01')).toBe(true);
    expect(response.body[0]).toEqual(expect.objectContaining({
      notification_id: expect.any(Number),
      user_id: 'student01',
      message_type: 'system',
      title: expect.any(String),
      message_content: expect.any(String),
      is_read: expect.any(Boolean),
      created_at: expect.any(String),
    }));
  });

  test('filters unread notifications and applies limit and offset', async () => {
    const unread = await request(app).get('/api/notifications?unread=true').set(auth('student01'));
    expect(unread.status).toBe(200);
    expect(unread.body.map((notification) => notification.title)).toEqual(['Third', 'Second']);

    const page = await request(app).get('/api/notifications?limit=1&offset=1').set(auth('student01'));
    expect(page.status).toBe(200);
    expect(page.body).toHaveLength(1);
    expect(page.body[0].title).toBe('Second');
  });
});

describe('notification read operations', () => {
  test('returns unread count for the current user', async () => {
    const response = await request(app).get('/api/notifications/unread-count').set(auth('student01'));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ unread: 2 });
  });

  test('marks its own notification as read and rejects another user notification', async () => {
    const own = await pool.query(
      'SELECT notification_id FROM notifications WHERE user_id = $1 AND title = $2',
      ['student01', 'Second']
    );
    const marked = await request(app).patch(`/api/notifications/${own.rows[0].notification_id}/read`)
      .set(auth('student01'));
    expect(marked.status).toBe(200);
    expect(marked.body).toEqual(expect.objectContaining({
      notification_id: own.rows[0].notification_id,
      user_id: 'student01',
      is_read: true,
    }));

    const other = await pool.query(
      'SELECT notification_id FROM notifications WHERE user_id = $1',
      ['student02']
    );
    const forbidden = await request(app).patch(`/api/notifications/${other.rows[0].notification_id}/read`)
      .set(auth('student01'));
    expect(forbidden.status).toBe(404);
  });

  test('marks all remaining own unread notifications as read only', async () => {
    const response = await request(app).patch('/api/notifications/read-all').set(auth('student01'));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ updated: 1 });
    const rows = await pool.query(
      'SELECT user_id, is_read FROM notifications ORDER BY user_id, notification_id'
    );
    expect(rows.rows.filter((row) => row.user_id === 'student01').every((row) => row.is_read)).toBe(true);
    expect(rows.rows.find((row) => row.user_id === 'student02').is_read).toBe(false);
  });
});
