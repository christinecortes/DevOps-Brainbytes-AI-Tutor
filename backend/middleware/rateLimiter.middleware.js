const rateLimit = require(
  'express-rate-limit'
);


// API RATE LIMITER
const rateLimiter = rateLimit({
  windowMs:
    15 * 60 * 1000,

  max: 1000,

  message: {
    success: false,

    message:
      'Too many requests. Please try again later.'
  },

  standardHeaders: true,

  legacyHeaders: false
});


module.exports = rateLimiter;