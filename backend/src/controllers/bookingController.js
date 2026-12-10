const pool = require('../config/db'); //database connection
const notifyBooking = require('../utils/notify');
const BLOCKED = ['Unavailable', 'Under Maintenance']; //statuses that cannot be booked

function parseData(value) { // turns text into a date, or null if invalid. This is used to validate date inputs from the frontend
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

//POST /api/bookings (any logged in user can book a resource)
exports.create = async (req, res) => {
  try {
    const { resource_id, start_time, end_time, purpose } = req.body; //read the form
    const resourceId = Number(resource_id);
    if (!Number.isInteger(resourceId)) return res.status(400).json({ message: 'Invalid resource ID' }); //validate the resource ID

    const start = parseData(start_time);
    const end = parseData(end_time);
    if (!start || !end) {
      return res.status(400).json({ message: 'Invalid start or end time' }); //validate the dates
    }
    if (end <= start) {
      return res.status(400).json({ message: 'End time must be after start time' }); //validate the date order
    }
    if (start < new Date()) {
      return res.status(400).json({ message: 'Start time must be in the future' }); //validate that the start time is in the future
    }
    const cleanPurpose = purpose ? String(purpose).trim() : ''; //validate the purpose
    if (!cleanPurpose || cleanPurpose.length > 255) {
      return res.status(400).json({ message: 'Purpose is required and must be less than 255 characters' });
    }
    const resource = await pool.query(
      'SELECT resource_status FROM resources WHERE id_no = $1', [resourceId]
    );
    if (resource.rows.length === 0) {
      return res.status(404).json({ message: 'Resource not found' }); //check if the resource exists
    }
    if (BLOCKED.includes(resource.rows[0].resource_status)) {
      return res.status(400).json({ message: `Resource is currently ${resource.rows[0].resource_status} and cannot be booked` }); //check if the resource is available
    }
    const result = await pool.query(
      `INSERT INTO bookings (resource_id, user_id, start_time, end_time, purpose)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [resourceId, req.user.username, start.toISOString(), end.toISOString(), cleanPurpose]
    );
    notifyBooking('received', result.rows[0].booking_id);
    res.status(201).json(result.rows[0]); //return the created booking
  } catch (err) {
    if (err.code === '23P01') { //db blocked an overlapping booking
      return res.status(400).json({ message: 'This resource is already booked for the selected time range' });
    }
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

//GET /api/bookings (any logged in user can view their bookings)
exports.getMine = async (req, res) => {
  try {
    const values = [req.user.username]; //find the user first
    let where = 'WHERE b.user_id = $1';
    if (req.query.status) {
      values.push(req.query.status);
      where += `AND b.booking_status = $${values.length}`; //filter by status if provided
    }
    const result = await pool.query(
      `SELECT b.*, r.resource_name, r.resource_location
      FROM bookings b
      JOIN resources r ON r.id_no = b.resource_id
      ${where}
      ORDER BY b.start_time DESC`,
      values
    );
    res.json(result.rows); //return the list of bookings
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/bookings admin only
exports.getAll = async (req, res) => {
  try {
    const conditions = [];
    const values = [];
    if (req.query.status) {
      values.push(req.query.status);
      conditions.push(`b.booking_status = $${values.length}`); //filter by status if provided
    }
    if (req.query.resource_id) {
      values.push(Number(req.query.resource_id));
      conditions.push(`b.resource_id = $${values.length}`); //filter by resource if provided
    }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const result = await pool.query(
      `SELECT b.*, r.resource_name, u.f_name, u.l_name, u.email
      FROM bookings b
      JOIN resources r ON r.id_no = b.resource_id
      JOIN users u ON u.username = b.user_id
      ${where}
      ORDER BY b.start_time DESC`,
      values
    );
    res.json(result.rows); //return the list of bookings
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/bookings/:id (any logged in user can view their own booking, admin can view any booking)
exports.getOne = async (req, res) => {
  try {
    const id = Number(req.params.id); 
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid booking ID' }); //validate the ID
    const result = await pool.query(
      `SELECT b.*, r.resource_name, r.resource_location, u.f_name, u.l_name, u.email
      FROM bookings b
      JOIN resources r ON r.id_no = b.resource_id
      JOIN users u ON u.username = b.user_id
      WHERE b.booking_id = $1`,
      [id]
    );
    const booking = result.rows[0];
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.user_id !== req.user.username && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'You are not authorized to view this booking' }); //check if the user is authorized
    }
    res.json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/bookings/resource/:id/slots (busy times of a resource, any logged in user can view)
exports.getSlots = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid resource ID' });
    const result = await pool.query(
      `SELECT start_time, end_time, booking_status
      FROM bookings
      WHERE resource_id = $1 
        AND booking_status IN ('Pending', 'Approved')
        AND end_time > NOW()
        ORDER BY start_time`, [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// PATCH /api/bookings/:id/cancel (the owner/admin)
exports.cancel = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid booking ID' });
    const found = await pool.query(
      'SELECT * FROM bookings WHERE booking_id = $1', [id]
    );
    const booking = found.rows[0];
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const isAdmin = req.user.role === 'Admin'; //admins can cancel any booking
    if (booking.user_id !== req.user.username && !isAdmin) {
      return res.status(403).json({ message: 'You are not authorized to cancel this booking' }); //check if the user is authorized
    }
    if (!['Pending', 'Approved'].includes(booking.booking_status)) {
      return res.status(400).json ({ message: `A ${booking.booking_status} booking cannot be cancelled` }); //check if the booking can be cancelled
    }
    if (!isAdmin && new Date(booking.start_time) <= new Date()) {
      return res.status(400).json({ message: 'You cannot cancel a booking that has already started' }); //check if the booking has started
    }
    const result = await pool.query(
      `UPDATE bookings SET booking_status = 'Cancelled'
      WHERE booking_id = $1
      RETURNING *`, [id]
    );
        notifyBooking('cancelled', id);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

//PATCH /api/bookings/:id/status (admin only)
exports.review = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid booking ID' }); //validate the ID
    const { status, admin_comment } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be either Approved or Rejected' }); //validate the status
    }
    const comment = admin_comment ? String(admin_comment).trim() : null; //validate the comment
    if (comment && comment.length > 255) {
      return res.status(400).json({ message: 'Admin comment must be less than 255 characters' });
    }
    const result = await pool.query(
      `UPDATE bookings SET booking_status = $1, admin_comment = $2
      WHERE booking_id = $3 AND booking_status = 'Pending'
      RETURNING *`, [status, comment, id]  //the extra check stops admin clashing
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Booking was already reviewed' });
    }
    notifyBooking(status === 'Approved' ? 'approved' : 'rejected', id);
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }

};
