const Message = require('../models/message.model.js');
const Session = require('../models/session.model.js');
const aiService = require('../services/ai.service.js');
const generateSessionId = require('../utils/generateSessionId.js');
const buildPagination = require('../utils/pagination.js');
const { aiResponseDuration, questionsTotal, tutoringSessionsTotal } = require('../metrics.js');

// SEND MESSAGE
const sendMessage = async (req, res) => {
  try {
    const { text, sessionId } = req.body;
    const userId = req.user._id;

    if (!text || text.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Message text is required',
      });
    }

    let activeSessionId = sessionId;

    if (activeSessionId) {
      const owned = await Session.findOne({
        sessionId: activeSessionId,
        userId,
      });
      if (!owned) {
        activeSessionId = generateSessionId();
      }
    } else {
      activeSessionId = generateSessionId();
    }

    const previousMessages = await Message.find({
      sessionId: activeSessionId,
      userId,
    }).sort({ createdAt: 1 });

    const userMessage = await Message.create({
      text,
      sender: 'user',
      sessionId: activeSessionId,
      userId,
    });

    const endAiTimer = aiResponseDuration.startTimer();
    const aiResult = await aiService.generateResponse(text, previousMessages);
    endAiTimer();
    questionsTotal.inc();

    const subject = aiResult.subject || aiResult.category || 'General';

    const aiMessage = await Message.create({
      text: aiResult.response,
      sender: 'ai',
      sessionId: activeSessionId,
      userId,
      category: subject,
      questionType: aiResult.questionType,
      sentiment: aiResult.sentiment,
    });

    const existingSession = await Session.findOne({
      sessionId: activeSessionId,
    });

    if (!existingSession) {
      const title = text.length > 40 ? text.slice(0, 37) + '...' : text;
      await Session.create({
        sessionId: activeSessionId,
        userId,
        title,
        subject,
        lastActivity: new Date(),
      });
      tutoringSessionsTotal.inc();
    } else {
      existingSession.lastActivity = new Date();
      if (existingSession.subject === 'General' && subject !== 'General') {
        existingSession.subject = subject;
      }
      await existingSession.save();
    }

    return res.status(201).json({
      success: true,
      sessionId: activeSessionId,
      userMessage,
      aiMessage,
    });
  } catch (error) {
    console.error('Send message error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
    });
  }
};

// GET CHAT HISTORY FOR ONE SESSION
const getChatHistory = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { page, limit } = req.query;
    const userId = req.user._id;

    const owned = await Session.findOne({ sessionId, userId });
    if (!owned) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
      });
    }

    const pagination = buildPagination(page, limit);

    const messages = await Message.find({
      sessionId,
      userId,
    })
      .sort({ createdAt: 1 })
      .skip(pagination.skip)
      .limit(pagination.limit);

    return res.status(200).json({
      success: true,
      page: pagination.page,
      limit: pagination.limit,
      count: messages.length,
      data: messages,
    });
  } catch (error) {
    console.error('Get history error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
    });
  }
};

// LIST CURRENT USER'S SESSIONS
const getUserSessions = async (req, res) => {
  try {
    const userId = req.user._id;

    const sessions = await Session.find({ userId }).sort({ lastActivity: -1 }).lean();

    const enriched = await Promise.all(
      sessions.map(async (s) => {
        const userMsgCount = await Message.countDocuments({
          sessionId: s.sessionId,
          userId,
          sender: 'user',
        });
        const firstUserMsg = await Message.findOne({
          sessionId: s.sessionId,
          userId,
          sender: 'user',
        })
          .sort({ createdAt: 1 })
          .select('text createdAt');

        return {
          sessionId: s.sessionId,
          title: s.title,
          subject: s.subject,
          lastActivity: s.lastActivity,
          createdAt: s.createdAt,
          messageCount: userMsgCount,
          firstMessageText: firstUserMsg ? firstUserMsg.text : null,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    console.error('Get user sessions error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
    });
  }
};

// RENAME A SESSION
const renameSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { title } = req.body;
    const userId = req.user._id;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const session = await Session.findOne({ sessionId, userId });
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    session.title = title.trim();
    await session.save();

    return res.status(200).json({
      success: true,
      session: { sessionId, title: session.title },
    });
  } catch (error) {
    console.error('Rename session error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  sendMessage,
  getChatHistory,
  getUserSessions,
  renameSession,
};
