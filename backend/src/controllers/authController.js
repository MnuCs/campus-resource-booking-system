const bcrypt = require('bcryptjs'); //hashes passwords
const jwt = require('jsonwebtoken'); //creates login tokens
const crypto = require('crypto'); //creates random tokens
const pool = require('../config/db'); //database connection
const sendEmail = require('../utils/sendEmail'); //function to send emails

//POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body; // read the form data
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });//check if all fields are provided
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' }); //enforces the minimum password length
    }
    const cleanEmail = email.toLowerCase().trim(); //ensure valid email format
    const exists = await pool.query(
      'SELECT user_id FROM users WHERE email = $1', [cleanEmail]
    );
    if (exists.rows.length > 0) {
      return res.status(409).json({ message: 'Email already exists' }); //check if email already exists
    }
    const hash = await bcrypt.hash(password, 10); //hash the password
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING user_id, name, email, role`, //role defaults to 'student'
      [name.trim(), cleanEmail, hash]
    );
    res.status(201).json({ message: 'User registered successfully', user: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

//POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body; // read the form data
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' }); //check if all fields are provided
    }
    const result =  await pool.query(
      'SELECT * FROM users WHERE email =$1', [email.toLowerCase().trim()]
    );
    const user = result.rows[0];
    if (!user) {
      return res.status(401).json ({ message: 'Invalid email or password' }); //check if user exists
    }
    const ok = await bcrypt.compare(password, user.password_hash); //compare to hash
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password' }); //check if password is correct

    }
    const token = jwt.sign(
      { id: user.user_id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
    res.json({ 
      token,
      user: { id: user.user_id, name: user.name, email: user.email, role: user.role },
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
      'SELECT user_id FROM users WHERE email = $1', [email.toLowerCase().trim()]
    );
    const user = result.rows[0];
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex'); //hashes the token for security
      await pool.query( 'DELETE FROM password_resets WHERE user_id = $1', [user.user_id]);
      await pool.query(
        `INSERT INTO password_resets (user_id, token_hash, expires_at)
        VALUES($1, $2, NOW() + INTERVAL '1 hour')`
        [user.user_id, tokenHash]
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
    if (!token || !newPassword || newPassword.length < 8) {
      return res.status(400).json ({ message: 'Invalid request' }); //check if all fields are provided and password is valid
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex'); //hashes the token for security
    const result = await pool.query(
      'SELECT user_id FROM password_resets WHERE token_hash = $1 AND expires_at > NOW()', [tokenHash]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired token' }); //check if token is valid
    }
    const userId = result.rows[0].user_id //who the token belongs to
    const hash = await bcrypt.hash(newPassword, 10); //hash the new password
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE user_id = $2', [hash, userId]
    );
    await pool.query(
      'DELETE FROM password_resets WHERE user_id = $1', [userId]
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
      'SELECT user_id, name, email, role FROM users WHERE user_id = $1', [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
