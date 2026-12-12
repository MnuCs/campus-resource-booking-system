const request = require('supertest');
const jwt = require('jsonwebtoken');
const pool = require('../src/config/db');

jest.mock('../src/utils/sendEmail', () => jest.fn().mockResolvedValue());

const app = require('../server');
const auth = (username = 'admin01', role = 'Admin') => ({
  Authorization: `Bearer ${jwt.sign({ username, role }, process.env.JWT_SECRET, { algorithm: 'HS256' })}`,
});

beforeAll(async () => {
  await pool.query('TRUNCATE notifications, bookings, password_resets, resources, users RESTART IDENTITY CASCADE');
  await pool.query(
    `INSERT INTO users (username, email, full_name, user_role, password_hash) VALUES
     ('admin01', 'admin01@mnu.ac.ke', 'Admin One', 'Admin', 'x'),
     ('student01', 'student01@mnu.ac.ke', 'Student One', 'User', 'x')`
  );
  const inserted = await pool.query(
    `INSERT INTO resources (resource_name, resource_type, resource_description, resource_location, resource_capacity) VALUES
     ('Top Resource', 'room', 'Top report fixture', 'Block A', 10),
     ('Second Resource', 'sports', 'Second report fixture', 'Block B', 20),
     ('Unused Resource', 'vehicle', 'Unused report fixture', 'Block C', 5)
     RETURNING id_no`
  );
  const [top, second] = inserted.rows.map((row) => row.id_no);
  const bookings = [
    [top, '2025-01-01T07:00:00Z', '2025-01-01T10:00:00Z', 'Approved'],
    [top, '2025-01-02T07:00:00Z', '2025-01-02T10:00:00Z', 'Approved'],
    [top, '2025-01-03T07:00:00Z', '2025-01-03T10:00:00Z', 'Approved'],
    [top, '2025-01-02T11:00:00Z', '2025-01-02T12:00:00Z', 'Pending'],
    [top, '2025-01-03T11:00:00Z', '2025-01-03T12:00:00Z', 'Rejected'],
    [top, '2025-01-03T12:00:00Z', '2025-01-03T13:00:00Z', 'Cancelled'],
    [second, '2025-01-31T06:00:00Z', '2025-01-31T08:00:00Z', 'Approved'],
  ];
  for (const [resourceId, start, end, status] of bookings) {
    await pool.query(
      `INSERT INTO bookings (resource_id, user_id, start_time, end_time, purpose, booking_status)
       VALUES ($1, 'admin01', $2, $3, 'Report fixture', $4)`,
      [resourceId, start, end, status]
    );
  }
});
afterAll(async () => {
  await pool.query('TRUNCATE notifications, bookings, password_resets, resources, users RESTART IDENTITY CASCADE');
  await pool.end();
});

describe('report aggregation', () => {
  test('orders most-used resources by approved booking count', async () => {
    const response = await request(app)
      .get('/api/reports/most-used?from=2025-01-01&to=2025-01-31')
      .set(auth());
    expect(response.status).toBe(200);
    expect(response.body.resources.map((resource) => resource.resource_name))
      .toEqual(['Top Resource', 'Second Resource']);
    expect(response.body.resources.map((resource) => resource.total_bookings)).toEqual([3, 1]);
  });

  test.each(['day', 'week', 'month'])('groups statistics by %s with per-status counts', async (period) => {
    const response = await request(app)
      .get(`/api/reports/stats?period=${period}&from=2025-01-01&to=2025-01-31`)
      .set(auth());
    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      total: 7,
      Pending: 1,
      Approved: 4,
      Rejected: 1,
      Cancelled: 1,
    });
    expect(response.body.breakdown.length).toBe(period === 'day' ? 4 : period === 'week' ? 2 : 1);
    expect(response.body.breakdown.every((row) => (
      Number.isInteger(row.count) &&
      Number.isInteger(row.pending) &&
      Number.isInteger(row.approved) &&
      Number.isInteger(row.rejected) &&
      Number.isInteger(row.cancelled)
    ))).toBe(true);
  });

  test('includes the full last day when `to` is date-only', async () => {
    const response = await request(app)
      .get('/api/reports/stats?period=day&from=2025-01-31&to=2025-01-31')
      .set(auth());
    expect(response.status).toBe(200);
    expect(response.body.summary.total).toBe(1);
    expect(response.body.breakdown[0].period).toBe('2025-01-31');
  });

  test('accepts full ISO date-times and rejects invalid or reversed ranges', async () => {
    const isoRange = new URLSearchParams({
      period: 'day',
      from: '2025-01-01T00:00:00+03:00',
      to: '2025-01-31T23:59:59+03:00',
    });
    const isoResponse = await request(app).get(`/api/reports/stats?${isoRange}`).set(auth());
    expect(isoResponse.status).toBe(200);

    const invalid = await request(app)
      .get('/api/reports/stats?from=2025-02-31&to=2025-03-01')
      .set(auth());
    expect(invalid.status).toBe(400);

    const reversed = await request(app)
      .get('/api/reports/stats?from=2025-02-02&to=2025-02-01')
      .set(auth());
    expect(reversed.status).toBe(400);
  });

  test('calculates and sorts utilization using the estimated daily hours', async () => {
    const response = await request(app)
      .get('/api/reports/utilization?from=2025-01-01&to=2025-01-03&hours_per_day=12')
      .set(auth());
    expect(response.status).toBe(200);
    expect(response.body.available_hours_per_resource).toBe(36);
    expect(response.body.note).toMatch(/estimate.*hours_per_day.*not actual availability schedules/i);
    const topResource = response.body.resources.find((resource) => resource.resource_name === 'Top Resource');
    expect(topResource).toMatchObject({
      resource_name: 'Top Resource',
      booked_hours: 9,
      utilization_percent: 25,
    });
    expect(response.body.resources[0].utilization_percent)
      .toBeGreaterThanOrEqual(response.body.resources[1].utilization_percent);
  });

  test('denies reports to non-admin users', async () => {
    const response = await request(app).get('/api/reports/most-used').set(auth('student01', 'User'));
    expect(response.status).toBe(403);
  });
});
