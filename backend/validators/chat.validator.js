const {
  body,
  param
} = require(
  'express-validator'
);


// SEND MESSAGE VALIDATION
const sendMessageValidator = [

  body('text')
    .notEmpty()
    .withMessage(
      'Message text is required'
    )
    .isLength({
      min: 1,
      max: 1000
    })
    .withMessage(
      'Message must be between 1 and 1000 characters'
    )
];


// CHAT HISTORY VALIDATION
const historyValidator = [

  param('sessionId')
    .notEmpty()
    .withMessage(
      'Session ID is required'
    )
];


module.exports = {
  sendMessageValidator,
  historyValidator
};