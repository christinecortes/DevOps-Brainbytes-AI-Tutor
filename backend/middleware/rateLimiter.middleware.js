const rateLimit = require('express-rate-limit');

// GENERAL RATE LIMITER — applies to almost every route
// Each IP address can make 300 requests every 15 minutes.
// Why 300: a student actively chatting sends about 1 request every
// 3-10 seconds, so even a long, busy session stays well under that
// number. This still stops one IP from hammering the server, without
// getting in the way of normal use.
// /api/health is skipped so health checks are never blocked.
//
// For a k6 capacity run at 100 concurrent VUs (monitoring/load-test.js),
// temporarily raise max here — every VU shares one IP, so 300 gets hit
// within the first minute otherwise. See docs/performance.md.
const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes

  max: 300,

  message: {
    success: false,

    message: 'Too many requests. Please try again later.',
  },

  standardHeaders: true,

  legacyHeaders: false,

  skip: (req) => req.path === '/api/health',
});

// LOGIN/REGISTER RATE LIMITER — stricter, only for /api/auth routes
// Each IP address gets only 10 attempts every 15 minutes, so someone
// can't sit there guessing passwords over and over.
// Successful logins don't count against this limit — only failed ones
// do. So a real user logging in many times in a row is fine; it's only
// repeated wrong-password attempts that get blocked.
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes

  max: 10,

  skipSuccessfulRequests: true,

  message: {
    success: false,

    message: 'Too many attempts. Please try again in 15 minutes.',
  },

  standardHeaders: true,

  legacyHeaders: false,
});

module.exports = { rateLimiter, authRateLimiter };
