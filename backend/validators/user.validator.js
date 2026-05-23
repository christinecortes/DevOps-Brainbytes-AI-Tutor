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
    ),

  body('avatarEmoji')
    .optional()
    .isString()
    .withMessage('Avatar emoji must be a string'),

  body('dailyMinutesGoal')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('Daily minutes goal must be between 1 and 1440'),

  body('studyGoals')
    .optional()
    .isString()
    .isLength({ max: 240 })
    .withMessage('Study goals must be 240 characters or fewer')
];


module.exports = {
  updateProfileValidator
};