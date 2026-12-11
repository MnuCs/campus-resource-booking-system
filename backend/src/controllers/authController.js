const bcrypt = require('bcryptjs'); //hashes passwords
const jwt = require('jsonwebtoken'); //creates login tokens
const crypto = require('crypto'); //creates random tokens
const pool = require('../config/db'); //database connection
const sendEmail = require('../utils/sendEmail'); //function to send emails

//POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { username, email, f_name, m_name, l_name, school, dept, password } = req.body; 
    if (!username || !email || !f_name || !l_name || !school || !dept || !password) {
      return res.status(400).json({ message: 'All fields are required' }); 
    }
    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({ message: 'Password must be at least 8 and atmost 72 characters long' }); 
    }
    const cleanEmail = email.toLowerCase().trim(); //normalize email
    const emailPattern = /^[A-Za-z0-9._%+-]+@(students\.)?mnu\.ac\.ke$/i; //regex pattern to match MNU email addresses
    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json ({ message: 'Email must be a valid MNU email address' }); //check if email is valid
    }
    if (username.trim().length > 20 || cleanEmail.length > 40 || f_name.trim().length > 15 || (m_name && m_name.trim().length > 15) || l_name.trim().length > 15 || school.trim().length > 4 || dept.trim().length > 4) {
      return res.status(400).json ({ message: 'One or more fields exceed the maximum allowed length' }); //check if any field exceeds max length 
    }
    const exists = await pool.query(
      'SELECT 1 FROM users WHERE username = $1 OR email = $2', [username.trim(), cleanEmail]
    );
    if (exists.rows.length > 0){
      return res.status(400).json ({ message: 'Username or email already exists' });
    }
    const hash = await bcrypt.hash(password, 10); //hash the password
    const result = await pool.query(
      `INSERT INTO users (username, email, f_name, m_name, l_name, school, dept, password_hash)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING username, email, f_name, m_name, l_name, school, dept, user_role`,
      [username.trim(), cleanEmail, f_name.trim(), m_name ? m_name.trim() : null, l_name.trim(), school.trim(), dept.trim(), hash]
    );
    res.status(201).json ({ message: 'User registered successfully', user: result.rows[0] });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

//POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, username, password } = req.body;       // frontend may send either one
    const identifier = String(email || username || '').toLowerCase().trim(); // what the user typed
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Username or email and password are required' });
    }
    const result = await pool.query(
      'SELECT * FROM users WHERE lower(email) = $1 OR lower(username) = $1', [identifier]
    );
    const user = result.rows[0];
    if (!user) {
      return res.status(401).json ({ message: 'Invalid email or password' }); //check if user exists
    }
    const ok = await bcrypt.compare(password, user.password_hash); //compare to hash
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password' }); //check if password is correct

    }

    // Use user_role from the database so the JWT role matches the
    // role returned by the login API and checked by authorization middleware.
    const token = jwt.sign(
      { username: user.username, role: user.user_role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d', algorithm: 'HS256' }
    );
    res.json({ 
      token,
      user: { username: user.username, f_name: user.f_name, l_name: user.l_name, email: user.email, role: user.user_role},
    });
  } catch(err){
    console.error(err);
    res.status(500).json({ message: 'Server error' });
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
        VALUES ($1, $2, NOW() + INTERVAL '1 hour)`,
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
      'SELECT username, email, f_name, m_name, l_name, school, dept, user_role FROM users WHERE  username = $1', [req.user.username]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
