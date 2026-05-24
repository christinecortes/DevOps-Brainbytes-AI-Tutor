const express = require('express');

const {
  sendMessage,
  getChatHistory,
  getUserSessions,
  renameSession
} = require('../controllers/chat.controller.js');

const {
  sendMessageValidator,
  historyValidator
} = require('../validators/chat.validator.js');

const validationMiddleware = require(
  '../middleware/validation.middleware.js'
);

const authMiddleware = require(
  '../middleware/auth.middleware.js'
);

const router = express.Router();


// LIST CURRENT USER'S CHAT SESSIONS
router.get(
  '/sessions',
  authMiddleware,
  getUserSessions
);


// SEND MESSAGE
router.post(
  '/send',
  authMiddleware,
  sendMessageValidator,
  validationMiddleware,
  sendMessage
);


// GET CHAT HISTORY FOR A SESSION
router.get(
  '/history/:sessionId',
  authMiddleware,
  historyValidator,
  validationMiddleware,
  getChatHistory
);


// RENAME A SESSION
router.patch(
  '/sessions/:sessionId',
  authMiddleware,
  renameSession
);


module.exports = router;
