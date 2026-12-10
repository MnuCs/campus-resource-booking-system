const rateLimit = require('express-rate-limit') //counts requests per ip

function make(windowMs, limit, message, extra = {}) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
    ...extra,
  });
}

//whole api: 300 reqs/min/ip
exports.globalLimiter = make(15 * 60 * 1000, 300, 'Too many requests, try again later');

//login: 10 failed attempts /15 mins, succesfull log in aint counted
exports.loginLimiter = make(15 * 60 * 1000, 10, 'Too many login attempts, try again in 15 minutes', { skipSuccessfulRequests: true });

//register: 10/hour
exports.registerLimiter = make(60 * 60 * 1000, 10, 'Too many registration, try again later');

//forgot and reset pasword: 5/hour
exports.resetLimiter = make(60 * 60 * 1000, 5, 'Too many requests, try again later');