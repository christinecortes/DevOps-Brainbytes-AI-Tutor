const express = require('express');

const {
  register,
  login
} = require(
  '../controllers/auth.controller.js'
);

const {
  registerValidator,
  loginValidator
} = require(
  '../validators/auth.validator.js'
);

const validationMiddleware =
  require(
    '../middleware/validation.middleware.js'
  );

const router = express.Router();


// REGISTER USER
router.post(
  '/register',
  registerValidator,
  validationMiddleware,
  register
);


// LOGIN USER
router.post(
  '/login',
  loginValidator,
  validationMiddleware,
  login
);


module.exports = router;