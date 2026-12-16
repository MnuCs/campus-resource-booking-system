const pool = require('../config/db');
const sendEmail = require('./sendEmail');
const pending = new Set();

function fmt(date) {
  return new Date(date).toLocaleString('en-KE', {
    timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short',
  }); //shows a date in kenya time
}

function when(b) {
  return `from ${fmt(b.start_time)} to ${fmt(b.end_time)}`;
}

const EVENTS = {
  received: (b) => ({
    type: 'system',
    title: 'Booking request received',
    message: `Your request for ${b.resource_name} ${when(b)} has been received and is waiting for approval.`,
  }),
  approved: (b) => ({
    type: 'booking_approved',
    title: 'Booking approved',
    message: `Your booking for ${b.resource_name} ${when(b)} has been approved.${b.admin_comment ? ' Note: ' + b.admin_comment : ''}`,
  }),
  rejected: (b) => ({
    type: 'booking_rejected',
    title: 'Booking rejected',
    message: `Your booking for ${b.resource_name} ${when(b)} was rejected. Reason: ${b.admin_comment || 'not given'}`,
  }),
  cancelled: (b) => ({
    type: 'booking_cancelled',
    title: 'Booking cancelled',
    message: `Your booking for ${b.resource_name} ${when(b)} has been cancelled.`,
  }),
};

async function sendBookingNotification(event, bookingId) {
  try {
    const result = await pool.query(
      `SELECT b.*, r.resource_name, u.email, u.full_name
      FROM bookings b
      JOIN resources r ON r.id_no = b.resource_id
      JOIN users u ON u.username = b.user_id
      WHERE b.booking_id = $1`, [bookingId]
    );
    const b = result.rows[0];
    if (!b) return; //booking not found, nothing to return
    const n = EVENTS[event](b);
    await pool.query(
      `INSERT INTO notifications (user_id, booking_id, message_type, title, message_content)
      VALUES ($1, $2, $3, $4, $5)`,
      [b.user_id, b.booking_id, n.type, n.title, n.message]
    );
    try {
      await sendEmail(b.email, `CRBS: ${n.title}`, `Hello ${b.full_name}, \n\n${n.message}\n\nCRBS Team`);
    } catch (mailErr) {
      console.error('Email failed:', mailErr.message);
    }

  } catch (err) {
    console.error('Notification failed:', err.message);
  }

}

function notifyBooking(event, bookingId) {
  const promise = sendBookingNotification(event, bookingId);
  pending.add(promise);
  promise.then(() => pending.delete(promise), () => pending.delete(promise));
  return promise;
}

notifyBooking.idle = () => Promise.allSettled([...pending]);

module.exports = notifyBooking;