// Tests the chat controller functions (sendMessage, getChatHistory, getUserSessions)
// in isolation. All models and the AI service are mocked.
jest.mock('../../../models/message.model.js');
jest.mock('../../../models/session.model.js');
jest.mock('../../../services/ai.service.js');
jest.mock('../../../utils/generateSessionId.js');

const Message = require('../../../models/message.model.js');
const Session = require('../../../models/session.model.js');
const aiService = require('../../../services/ai.service.js');
const generateSessionId = require('../../../utils/generateSessionId.js');
const { sendMessage, getChatHistory, getUserSessions } = require('../../../controllers/chat.controller');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

const FAKE_USER = { _id: 'user-id-123' };
const FAKE_SESSION_ID = 'session-abc-123';
const FAKE_AI_RESULT = {
  response: 'Algebra is a branch of mathematics.',
  subject: 'Math',
  questionType: 'Definition',
  sentiment: 'Neutral',
  suggestions: [],
};

beforeEach(() => {
  generateSessionId.mockReturnValue(FAKE_SESSION_ID);
  aiService.generateResponse.mockResolvedValue(FAKE_AI_RESULT);
});

describe('sendMessage', () => {
  // Valid text with no existing session creates messages and returns 201
  it('returns 201 with sessionId, userMessage, and aiMessage on success', async () => {
    const userMsg = { _id: 'u1', text: 'What is algebra?', sender: 'user' };
    const aiMsg   = { _id: 'a1', text: FAKE_AI_RESULT.response, sender: 'ai' };

    Message.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });
    Message.create.mockResolvedValueOnce(userMsg).mockResolvedValueOnce(aiMsg);
    Session.findOne.mockResolvedValue(null);
    Session.create.mockResolvedValue({});

    const req = { user: FAKE_USER, body: { text: 'What is algebra?' } };
    const res = mockRes();

    await sendMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, sessionId: FAKE_SESSION_ID })
    );
  });

  // The AI service must be called with the user's text
  it('calls aiService.generateResponse with the message text', async () => {
    Message.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });
    Message.create.mockResolvedValue({});
    Session.findOne.mockResolvedValue(null);
    Session.create.mockResolvedValue({});

    const req = { user: FAKE_USER, body: { text: 'What is gravity?' } };
    const res = mockRes();

    await sendMessage(req, res);

    expect(aiService.generateResponse).toHaveBeenCalledWith(
      'What is gravity?',
      expect.any(Array)
    );
  });

  // Empty text must fail with 400 before hitting the AI service
  it('returns 400 without calling AI service when text is empty', async () => {
    const req = { user: FAKE_USER, body: { text: '' } };
    const res = mockRes();

    await sendMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(aiService.generateResponse).not.toHaveBeenCalled();
  });

  // When a valid sessionId is provided and owned by the user, it is reused
  it('reuses the provided sessionId when it belongs to the requesting user', async () => {
    Session.findOne.mockResolvedValueOnce({ sessionId: FAKE_SESSION_ID, userId: FAKE_USER._id });
    Message.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });
    Message.create.mockResolvedValue({});
    Session.findOne.mockResolvedValueOnce({
      sessionId: FAKE_SESSION_ID,
      subject: 'General',
      lastActivity: new Date(),
      save: jest.fn(),
    });

    const req = { user: FAKE_USER, body: { text: 'Hello', sessionId: FAKE_SESSION_ID } };
    const res = mockRes();

    await sendMessage(req, res);

    const payload = res.json.mock.calls[0][0];
    expect(payload.sessionId).toBe(FAKE_SESSION_ID);
  });

  // AI service error propagates as 500
  it('returns 500 when the AI service throws an error', async () => {
    Message.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });
    Message.create.mockResolvedValue({});
    Session.findOne.mockResolvedValue(null);
    aiService.generateResponse.mockRejectedValue(new Error('AI failure'));

    const req = { user: FAKE_USER, body: { text: 'What is pi?' } };
    const res = mockRes();

    await sendMessage(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('getChatHistory', () => {
  // Owner can fetch their session history
  it('returns 200 with message list when session belongs to the requesting user', async () => {
    Session.findOne.mockResolvedValue({ sessionId: FAKE_SESSION_ID, userId: FAKE_USER._id });
    Message.find.mockReturnValue({
      sort:  jest.fn().mockReturnThis(),
      skip:  jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([{ _id: 'm1', text: 'hi', sender: 'user' }]),
    });

    const req = { user: FAKE_USER, params: { sessionId: FAKE_SESSION_ID }, query: {} };
    const res = mockRes();

    await getChatHistory(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, count: 1 })
    );
  });

  // Session not owned by user returns 404
  it('returns 404 when the session does not belong to the requesting user', async () => {
    Session.findOne.mockResolvedValue(null);

    const req = { user: FAKE_USER, params: { sessionId: 'other-session' }, query: {} };
    const res = mockRes();

    await getChatHistory(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: 'Session not found' })
    );
  });
});

describe('getUserSessions', () => {
  // Authenticated user gets their enriched session list
  it('returns 200 with count and enriched session data', async () => {
    Session.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([
        { sessionId: FAKE_SESSION_ID, userId: FAKE_USER._id, title: 'Algebra chat',
          subject: 'Math', lastActivity: new Date(), createdAt: new Date() },
      ]),
    });
    Message.countDocuments.mockResolvedValue(3);
    Message.findOne.mockReturnValue({
      sort:   jest.fn().mockReturnThis(),
      select: jest.fn().mockResolvedValue({ text: 'What is algebra?' }),
    });

    const req = { user: FAKE_USER };
    const res = mockRes();

    await getUserSessions(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, count: 1 })
    );
  });

  // User with no sessions gets an empty list
  it('returns count 0 and an empty data array for a new user', async () => {
    Session.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    });

    const req = { user: FAKE_USER };
    const res = mockRes();

    await getUserSessions(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, count: 0, data: [] })
    );
  });
});
