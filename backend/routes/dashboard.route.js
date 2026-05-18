const express = require('express');

const {
  getStats
} = require('../controllers/dashboard.controller.js');

const authMiddleware = require(
  '../middleware/auth.middleware.js'
);

const router = express.Router();


// GET STATS FOR CURRENT USER
router.get(
  '/stats',
  authMiddleware,
  getStats
);


module.exports = router;
