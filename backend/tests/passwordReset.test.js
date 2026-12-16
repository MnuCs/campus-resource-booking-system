const request = require('supertest');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

jest.mock('../src/utils/sendEmail', () => jest.fn().mockResolvedValue());

const sendEmail = require('../src/utils/sendEmail');
const app = require('../server');

beforeAll(async () => {
  await pool.query('TRUNCATE notifications, bookings, password_resets, resources, users RESTART IDENTITY CASCADE');
  await pool.query(
    `INSERT INTO users (username, email, full_name, user_role, password_hash)
     VALUES ('student01', 'student01@mnu.ac.ke', 'Student One', 'User', 'initial-hash')`
  );
});
afterEach(() => sendEmail.mockClear());
afterAll(() => pool.end());

async function requestReset(email = 'student01@mnu.ac.ke') {
  return request(app).post('/api/auth/forgot-password').send({ email });
}

function emailedToken() {
  const [, , text] = sendEmail.mock.calls[0];
  const match = text.match(/reset-password\/([a-f0-9]{64})/);
  if (!match) throw new Error('Reset token was not found in the mocked email');
  return match[1];
}

describe('forgot password', () => {
  test('creates a reset token that expires about one hour from now', async () => {
    const before = Date.now();
    const response = await requestReset();
    expect(response.status).toBe(200);
    const token = emailedToken();
    const result = await pool.query(
      'SELECT expires_at FROM password_resets WHERE token_hash = $1',
      [crypto.createHash('sha256').update(token).digest('hex')]
    );
    const expiresAt = new Date(result.rows[0].expires_at).getTime();
    expect(expiresAt).toBeGreaterThanOrEqual(before + 59 * 60 * 1000);
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + 61 * 60 * 1000);
  });

  test('returns the same response for an unknown email without inserting a token', async () => {
    const valid = await requestReset();
    const validResponse = { status: valid.status, body: valid.body };
    const unknown = await requestReset('unknown@mnu.ac.ke');
    expect({ status: unknown.status, body: unknown.body }).toEqual(validResponse);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    const result = await pool.query('SELECT COUNT(*)::int AS count FROM password_resets');
    expect(result.rows[0].count).toBe(1);
  });
});

describe('reset password', () => {
  test('uses a token once and marks it as used', async () => {
    await requestReset();
    const token = emailedToken();
    const first = await request(app).post('/api/auth/reset-password')
      .send({ token, newPassword: 'new-password-123' });
    expect(first.status).toBe(200);
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const reset = await pool.query(
      'SELECT used FROM password_resets WHERE token_hash = $1',
      [hash]
    );
    expect(reset.rows[0].used).toBe(true);
    const user = await pool.query('SELECT password_hash FROM users WHERE username = $1', ['student01']);
    expect(await bcrypt.compare('new-password-123', user.rows[0].password_hash)).toBe(true);

    const second = await request(app).post('/api/auth/reset-password')
      .send({ token, newPassword: 'another-password-123' });
    expect(second.status).toBe(400);
  });

  test('rejects an expired token', async () => {
    const token = 'expired-test-token';
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await pool.query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at, created_at)
       VALUES ('student01', $1, NOW() - INTERVAL '30 minutes', NOW() - INTERVAL '2 hours')`,
      [hash]
    );
    const response = await request(app).post('/api/auth/reset-password')
      .send({ token, newPassword: 'new-password-123' });
    expect(response.status).toBe(400);
  });

  test('rejects a short new password', async () => {
    const response = await request(app).post('/api/auth/reset-password')
      .send({ token: 'any-token', newPassword: 'short' });
    expect(response.status).toBe(400);
  });
});
