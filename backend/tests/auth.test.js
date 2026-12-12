const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../src/config/db');

jest.mock('../src/utils/sendEmail', () => jest.fn().mockResolvedValue());

const app = require('../server');
const auth = (token) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  await pool.query('TRUNCATE notifications, bookings, password_resets, resources, users RESTART IDENTITY CASCADE');
  const passwordHash = await bcrypt.hash('correct-password', 10);
  await pool.query(
    `INSERT INTO users (username, email, full_name, user_role, password_hash) VALUES
     ('admin01', 'admin01@mnu.ac.ke', 'Admin One', 'Admin', $1),
     ('student01', 'student01@mnu.ac.ke', 'Student One', 'User', $1),
     ('staff01', 'staff01@mnu.ac.ke', 'Staff One', 'Staff', $1)`,
    [passwordHash]
  );
});
afterAll(() => pool.end());

describe('authentication and role claims', () => {
  test('login token and /me response agree on username and role', async () => {
    const response = await request(app).post('/api/auth/login')
      .send({ email: 'admin01@mnu.ac.ke', password: 'correct-password' });
    expect(response.status).toBe(200);
    expect(jwt.decode(response.body.token)).toMatchObject({ username: 'admin01', role: 'Admin' });

    const me = await request(app).get('/api/auth/me').set(auth(response.body.token));
    expect(me.status).toBe(200);
    expect(response.body.user.role).toBe(me.body.role);
  });

  test.each([
    ['Admin', 200],
    ['User', 403],
    ['Staff', 403],
  ])('the reports route authorizes %s with the expected status', async (role, status) => {
    const token = jwt.sign({ username: 'test-user', role }, process.env.JWT_SECRET, { algorithm: 'HS256' });
    const response = await request(app).get('/api/reports/most-used').set(auth(token));
    expect(response.status).toBe(status);
  });

  test.each([
    ['missing role', { username: 'test-user' }],
    ['unknown role', { username: 'test-user', role: 'Unknown' }],
  ])('rejects a token with a %s', async (_label, payload) => {
    const token = jwt.sign(payload, process.env.JWT_SECRET, { algorithm: 'HS256' });
    const response = await request(app).get('/api/reports/most-used').set(auth(token));
    expect(response.status).toBe(403);
  });

  test.each([
    ['invalid', 'not-a-token'],
    ['expired', jwt.sign({ username: 'admin01', role: 'Admin' }, process.env.JWT_SECRET, { expiresIn: '-1s' })],
  ])('rejects an %s token', async (_label, token) => {
    const response = await request(app).get('/api/reports/most-used').set(auth(token));
    expect(response.status).toBe(401);
  });
});

describe('registration and login validation', () => {
  test('rejects an email outside the school domain', async () => {
    const response = await request(app).post('/api/auth/register')
      .send({ full_name: 'New User', email: 'new@example.com', password: 'long-password' });
    expect(response.status).toBe(400);
  });

  test('rejects a short password', async () => {
    const response = await request(app).post('/api/auth/register')
      .send({ full_name: 'New User', email: 'new@mnu.ac.ke', password: 'short' });
    expect(response.status).toBe(400);
  });

  test('returns 409 for a duplicate email', async () => {
    const response = await request(app).post('/api/auth/register')
      .send({ full_name: 'Admin One', email: 'admin01@mnu.ac.ke', password: 'long-password' });
    expect(response.status).toBe(409);
  });

  test('returns 401 for a wrong password', async () => {
    const response = await request(app).post('/api/auth/login')
      .send({ email: 'admin01@mnu.ac.ke', password: 'wrong-password' });
    expect(response.status).toBe(401);
  });
});
