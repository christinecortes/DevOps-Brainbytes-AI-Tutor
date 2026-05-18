const {
  body
} = require(
  'express-validator'
);


// REGISTER VALIDATION
const registerValidator = [

  body('name')
    .notEmpty()
    .withMessage(
      'Name is required'
    )
    .isLength({ min: 2 })
    .withMessage(
      'Name must be at least 2 characters'
    ),

  body('email')
    .notEmpty()
    .withMessage(
      'Email is required'
    )
    .isEmail()
    .withMessage(
      'Invalid email format'
    ),

  body('password')
    .notEmpty()
    .withMessage(
      'Password is required'
    )
    .isLength({ min: 6 })
    .withMessage(
      'Password must be at least 6 characters'
    )
];


// LOGIN VALIDATION
const loginValidator = [

  body('email')
    .notEmpty()
    .withMessage(
      'Email is required'
    )
    .isEmail()
    .withMessage(
      'Invalid email format'
    ),

  body('password')
    .notEmpty()
    .withMessage(
      'Password is required'
    )
];


module.exports = {
  registerValidator,
  loginValidator
};