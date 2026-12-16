const bcrypt = require('bcryptjs'); //hashes passwords
const jwt = require('jsonwebtoken'); //creates login tokens
const crypto = require('crypto'); //creates random tokens
const pool = require('../config/db'); //database connection
const sendEmail = require('../utils/sendEmail'); //function to send emails

//POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { full_name, email, password } = req.body;
    const name = String(full_name || '').replace(/\s+/g, ' ').trim();
    const cleanEmail = String(email || '').toLowerCase().trim();
    if (!name || !cleanEmail || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Full name, school email and password are required' });
    }
    if (name.length < 2 || name.length > 60 || !/^[\p{L}\s'.-]*$/u.test(name)){
      return res.status(400).json({ message: 'Enter your full name (letters only, up to 60 characters)' });
    }
    if (cleanEmail.length > 40 || !/^[A-Za-z0-9._%+-]+@(students\.)?mnu\.ac\.ke$/i.test(cleanEmail)) {
      return res.status(400).json({ message: 'Use your school address' });
    }
    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({ message: 'Please choose a stronger password, at least 8 characters' });
    }
    const username = cleanEmail.split('@')[0];
    if (username.length > 20) {
      return res.status(400).json({ message: 'This email is too long to register. Contact an administrator'});
    }
    const exists = await pool.query(
      'SELECT 1 FROM users WHERE email = $1 OR username = $2', [cleanEmail, username]
    );
    if  (exists.rows.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists, please log in to that account using this email and your password' });
    }
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (username, email, full_name, password_hash)
      VALUES ($1, $2, $3, $4)
      RETURNING username, email, full_name, user_role AS role`,
      [username, cleanEmail, name, hash]
    );
    res.status(201).json({ message: 'User registered successfully', user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'An account with this email already exists'});
    }
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
}
};

//POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1', [email.toLocaleLowerCase().trim()]
    );
    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const token = jwt.sign(
      { username: user.username, role: user.user_role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d', algorithm: 'HS256' }
    );
    res.json({
      token,
      user: { username: user.username, email: user.email, full_name: user.full_name, role: user.user_role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// POST /api/auth/logout
exports.logout = (req, res) => {
  res.json ({ message: 'Logged out successfully.' });
};

//POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body; //read email
    if (!email) {
      return res.status(400).json({ message: 'Email is required' }); //if email is missing/not provided
    }
    const result = await pool.query(
      'SELECT username FROM users WHERE email = $1', [email.toLowerCase().trim()]
    );
    const user = result.rows[0];
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex'); //hashes the token for security
      await pool.query( 'DELETE FROM password_resets WHERE user_id = $1', [user.username]);
      await pool.query(
        `INSERT INTO password_resets (user_id, token_hash, expires_at)
        VALUES ($1, $2, NOW() + INTERVAL '1 hour')`,
        [user.username, tokenHash]
      );
      const link = `${process.env.CLIENT_URL}/reset-password/${token}`;
      await sendEmail(
        email, 'CRBS password reset',
        `Click the following link to reset your password: \n${link}\nThis link will expire in 1 hour.`
      );
    }
    res.json({ message: 'If that email exists, a reset link has been sent to it.' });
  } catch(err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

//POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body; //read token and new password
    if (!token || !newPassword || newPassword.length < 8 || newPassword.length > 72) {
      return res.status(400).json ({ message: 'Invalid request' }); 
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex'); //hashes the token for security
    const result = await pool.query(
      'SELECT user_id FROM password_resets WHERE token_hash = $1 AND expires_at > NOW() AND used = FALSE', [tokenHash]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired token' }); //check if token is valid
    }
    const userId = result.rows[0].user_id //who the token belongs to
    const hash = await bcrypt.hash(newPassword, 10); //hash the new password
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE username = $2', [hash, userId]
    );
    await pool.query(
      'UPDATE password_resets SET used = TRUE WHERE  token_hash = $1', [tokenHash]
    );
    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

//GET /api/auth/me
exports.me = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT username, email, full_name, school, dept, user_role AS role FROM users WHERE username = $1',
      [req.user.username]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error '});
  }
};