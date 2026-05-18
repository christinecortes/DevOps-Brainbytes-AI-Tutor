require('dotenv').config();

const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.route.js');
const chatRoutes = require('./routes/chat.route.js');
const userRoutes = require('./routes/user.route.js');
const learningMaterialRoutes = require('./routes/learningMaterial.route.js');
const dashboardRoutes = require('./routes/dashboard.route.js');

const rateLimiter = require('./middleware/rateLimiter.middleware.js');
const errorMiddleware = require('./middleware/error.middleware.js');

const app = express();


// MIDDLEWARE
app.use(cors());
app.use(express.json());


// RATE LIMITER
app.use(rateLimiter);


// BASE ROUTE
app.get('/', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Welcome to BrainBytes API'
  });
});


// HEALTH CHECK
app.get('/api/health', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Server is healthy'
  });
});


// API ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/users', userRoutes);
app.use('/api/materials', learningMaterialRoutes);
app.use('/api/dashboard', dashboardRoutes);


// ERROR HANDLER
app.use(errorMiddleware);


module.exports = app;
