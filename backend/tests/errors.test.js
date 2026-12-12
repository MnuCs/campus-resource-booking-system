const request = require('supertest');
const pool = require('../src/config/db');

jest.mock('../src/utils/sendEmail', () => jest.fn().mockResolvedValue());

const app = require('../server');

afterAll(() => pool.end());

describe('HTTP error responses', () => {
  test('returns 400 JSON for malformed JSON', async () => {
    const response = await request(app).post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'Invalid JSON' });
  });

  test('returns a JSON 404 for an unknown route', async () => {
    const response = await request(app).get('/api/unknown-route');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Route not found ' });
  });

  test('returns 413 for a body larger than the configured limit', async () => {
    const response = await request(app).post('/api/auth/login')
      .send({ value: 'x'.repeat(11 * 1024) });
    expect(response.status).toBe(413);
    expect(response.body).toEqual({ message: 'Request body too large' });
  });
});
