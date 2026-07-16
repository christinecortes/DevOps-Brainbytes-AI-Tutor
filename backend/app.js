require('dotenv').config();

const express = require('express');
const cors = require('cors');
const compression = require('compression');

const authRoutes = require('./routes/auth.route.js');
const chatRoutes = require('./routes/chat.route.js');
const userRoutes = require('./routes/user.route.js');
const dashboardRoutes = require('./routes/dashboard.route.js');

const { rateLimiter } = require('./middleware/rateLimiter.middleware.js');
const errorMiddleware = require('./middleware/error.middleware.js');
const { register, httpRequestDuration, httpRequestTotal } = require('./metrics.js');

const app = express();

// Trust the first proxy hop (Railway sits behind a reverse proxy in production).
// Without this, express-rate-limit keys off the proxy's IP instead of the real
// client IP, so every user shares one rate-limit bucket.
app.set('trust proxy', 1);

// MIDDLEWARE
app.use(cors());
app.use(compression());
app.use(express.json());

// METRICS MIDDLEWARE
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: req.route?.path || req.path,
      status_code: res.statusCode,
    };
    end(labels);
    httpRequestTotal.inc(labels);
  });
  next();
});

// RATE LIMITER
app.use(rateLimiter);

// PROMETHEUS METRICS
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// BASE ROUTE
app.get('/', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Welcome to BrainBytes API',
  });
});

// HEALTH CHECK
app.get('/api/health', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Server is healthy',
  });
});

// API ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);

// ERROR HANDLER
app.use(errorMiddleware);

module.exports = app;
