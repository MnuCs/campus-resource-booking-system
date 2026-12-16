const pool = require('../config/db');

//GET /api/notification?unread=true&limit=20&offset=0

exports.getMine = async (req, res) => {
  try {
    let where = 'WHERE user_id = $1';
    if (req.query.unread === 'true') where += ' AND is_read = FALSE';
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const offset = Math.max(parseInt(req.query.offset) || 0, 0);
    const result = await pool.query(
      `SELECT * FROM notifications ${where}
      ORDER BY created_at DESC LIMIT $2 OFFSET $3`,  //newest first
      [req.user.username, limit, offset]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error'});
  }
};

//GET /api/notifications/unread-count (for bell badge)

exports.unreadCount = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT COUNT(*)::int AS unread FROM notifications WHERE user_id = $1 AND is_read = FALSE',
      [req.user.username]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error '});
  }
};

//PATCH /api/notifications/read-all
exports.markAllRead = async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE',
      [req.user.username]
    );
    res.json({ updated: result.rowCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error '});
  }
};

//PATCH /api/notifications/:id/read
exports.markRead = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid id'});
    const result = await pool.query(
      `UPDATE notifications SET is_read = TRUE
      WHERE notification_id = $1 AND user_id = $2
      RETURNING *`, 
      [id, req.user.username]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};