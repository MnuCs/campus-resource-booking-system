const pool = require('../config/db'); 

const DAY_MS = 24 * 60 * 60 * 1000; //milliseconds in a day

function parseDate(value, isTo = false) {
  if (typeof value !== 'string') return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const utcStart = new Date(`${value}T00:00:00Z`);
    if (isNaN(utcStart.getTime()) || utcStart.toISOString().slice(0, 10) !== value) return null;
    const date = isTo ? new Date(utcStart.getTime() + DAY_MS).toISOString().slice(0, 10) : value;
    return new Date(`${date}T00:00:00+03:00`);
  }
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
}

function getRange(query) {
  const to = query.to ? parseDate(query.to, true) : new Date();
  const from = query.from
    ? parseDate(query.from)
    : to ? new Date(to.getTime() - 30 * DAY_MS) : null; //default to 30 days before 'to'
  if (!from || !to || isNaN(from.getTime()) || isNaN(to.getTime())) {
    return { error: 'from and to must be valid date-only or ISO date values' };
  }
  if (from >= to) return { error: 'from date must be before to date' };
  return { from, to };
}

// GET /api/reports/most-used?from=&to=&limit=10
exports.getMostUsed = async (req, res) => {
  try {
  const range = getRange(req.query);
  if (range.error) return res.status(400).json({ message: range.error });
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50); 
  const result = await pool.query(
    `SELECT r.id_no, r.resource_name, r.resource_type,
            COUNT(b.booking_id) ::int AS total_bookings,
            ROUND(SUM(EXTRACT(EPOCH FROM (b.end_time - b.start_time)) /3600)::numeric, 1) AS total_hours
      FROM resources r
      JOIN bookings b ON b.resource_id = r.id_no
      WHERE b.booking_status = 'Approved'
        AND b.start_time >= $1 AND b.end_time <= $2
      GROUP BY r.id_no
      ORDER BY total_bookings DESC, total_hours DESC
      LIMIT $3`,
    [range.from.toISOString(), range.to.toISOString(), limit]
  );
  res.json({ from: range.from, to: range.to, resources: result.rows });
} catch (err) {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
}
};

//GET /api/reports/stats?period=day|week|month
exports.stats = async (req, res) => {
  try {
    const range = getRange(req.query);
    if (range.error) return res.status(400).json({ message: range.error });
    const period = req.query.period || 'day';
    if (!['day', 'week', 'month'].includes(period)) {
      return res.status(400).json({ message: 'period must be one of: day, week, month' });
    }
    const f = range.from.toISOString();
    const t = range.to.toISOString();
    const byStatus = await pool.query(
      `SELECT booking_status, COUNT(*) ::int AS count
      FROM bookings
      WHERE start_time >= $1 AND end_time <= $2
      GROUP BY booking_status`,
      [f, t]
    );
    const over = await pool.query(
      `SELECT to_char(date_trunc($3::text, start_time AT TIME ZONE 'Africa/Nairobi'), 'YYYY-MM-DD') AS period,
              COUNT(*) ::int AS count,
              COUNT(*) FILTER (WHERE booking_status = 'Pending')::int AS pending,
              COUNT(*) FILTER (WHERE booking_status = 'Approved')::int AS approved,
              COUNT(*) FILTER (WHERE booking_status = 'Rejected')::int AS rejected,
              COUNT(*) FILTER (WHERE booking_status = 'Cancelled')::int AS cancelled
        FROM bookings
        WHERE start_time >= $1 AND end_time <= $2
        GROUP BY 1
        ORDER BY 1`,
      [f, t, period]
    );
    const summary = { total: 0, Pending: 0, Approved: 0, Rejected: 0, Cancelled: 0 };
    byStatus.rows.forEach((row) => {
      summary[row.booking_status] = row.count;
      summary.total += row.count;
    });
    res.json({ from: range.from, to: range.to, period, summary, breakdown: over.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/reports/utilization?from=&to=&hours_per_day=12
exports.utilization = async (req, res) => {
  try {
  const range = getRange(req.query);
  if (range.error) return res.status(400).json({ message: range.error });
  const hoursPerDay = Number(req.query.hours_per_day) || 12; //assumed bookable hours per day
  if (hoursPerDay < 1 || hoursPerDay > 24) {
    return res.status(400).json({ message: 'hours_per_day must be between 1 and 24' });
  }
  const result = await pool.query(
    `SELECT r.id_no, r.resource_name, r.resource_type,
            COALESCE(SUM(EXTRACT(EPOCH FROM (
              LEAST(b.end_time, $2::timestamptz) - GREATEST(b.start_time, $1::timestamptz))) / 3600), 0)::float AS booked_hours
      FROM resources r
      LEFT JOIN bookings b ON b.resource_id = r.id_no
        AND b.booking_status = 'Approved'
        AND b.end_time > $1::timestamptz AND b.start_time < $2::timestamptz
      GROUP BY r.id_no
      ORDER BY r.id_no`,
      [range.from.toISOString(), range.to.toISOString()]
  );
  const days = (range.to - range.from) / DAY_MS;
  const availableHours = days * hoursPerDay;
  const resources = result.rows.map((row) => ({
    ...row,
    booked_hours: Math.round(row.booked_hours * 10) / 10,
    utilization_percent: Math.min(100, Math.round((row.booked_hours / availableHours) * 1000) / 10), 
  }));
  resources.sort((a, b) => b.utilization_percent - a.utilization_percent); //busiest first
  res.json({
    from: range.from,
    to: range.to,
    hours_per_day: hoursPerDay,
    available_hours_per_resource: Math.round(availableHours * 10) / 10,
    note: 'Utilization percentage is an estimate based on hours_per_day, not actual availability schedules.',
    resources,
  });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};