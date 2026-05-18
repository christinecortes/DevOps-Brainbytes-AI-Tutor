const {
  body
} = require(
  'express-validator'
);


// UPDATE PROFILE VALIDATION
const updateProfileValidator = [

  body('name')
    .optional()
    .isLength({ min: 2 })
    .withMessage(
      'Name must be at least 2 characters'
    ),

  body('preferredSubjects')
    .optional()
    .isArray()
    .withMessage(
      'Preferred subjects must be an array'
    )
];


module.exports = {
  updateProfileValidator
};