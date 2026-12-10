const express = require('express');
const auth = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { loginLimiter, registerLimiter, resetLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/register', registerLimiter, auth.register);
router.post('/login',loginLimiter, auth.login);
router.post('/logout', auth.logout);
router.post('/forgot-password',resetLimiter, auth.forgotPassword);
router.post('/reset-password',resetLimiter, auth.resetPassword);
router.get('/me', authenticate, auth.me);

module.exports = router;