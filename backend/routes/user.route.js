const express = require('express');

const {
  getProfile,
  updateProfile
} = require(
  '../controllers/user.controller.js'
);

const authMiddleware = require(
  '../middleware/auth.middleware.js'
);

const {
  updateProfileValidator
} = require(
  '../validators/user.validator.js'
);

const validationMiddleware =
  require(
    '../middleware/validation.middleware.js'
  );

const router = express.Router();


// GET USER PROFILE
router.get(
  '/profile',
  authMiddleware,
  getProfile
);


// UPDATE USER PROFILE
router.put(
  '/profile',
  authMiddleware,
  updateProfileValidator,
  validationMiddleware,
  updateProfile
);


module.exports = router;