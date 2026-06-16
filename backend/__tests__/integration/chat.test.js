// Integration tests for the chat API: POST /api/chat/send,
// GET /api/chat/history/:sessionId, and GET /api/chat/sessions.
// Covers the full request → AI service → MongoDB → response flow.
const request = require('supertest');
const app = require('../../app');
const { clearCollections } = require('../helpers/db');

let token;

beforeEach(async () => {
  await clearCollections();
  const res = await request(app).post('/api/auth/register').send({
    name: 'Alice',
    email: 'alice@example.com',
    password: 'Password123!',
  });
  token = res.body.token;
});

describe('POST /api/chat/send', () => {
  // Valid message creates a session and returns both messages
  it('returns 201 with sessionId, userMessage, and aiMessage', async () => {
    const res = await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is photosynthesis?' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.sessionId).toBeTruthy();
    expect(res.body.userMessage.text).toBe('What is photosynthesis?');
    expect(res.body.aiMessage.text).toBeTruthy();
  });

  // The AI response must be a non-empty string
  it('returns a non-empty AI response text', async () => {
    const res = await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is gravity?' });

    expect(typeof res.body.aiMessage.text).toBe('string');
    expect(res.body.aiMessage.text.length).toBeGreaterThan(0);
  });

  // Sending a second message with the returned sessionId keeps the same session
  it('continues the same session when sessionId is passed in the second message', async () => {
    const first = await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is algebra?' });

    const second = await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Tell me more', sessionId: first.body.sessionId });

    expect(second.body.sessionId).toBe(first.body.sessionId);
  });

  // AI service interaction: asking about pi returns a math response
  it('classifies a pi question as Math subject', async () => {
    const res = await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is pi?' });

    expect(res.body.aiMessage.category).toBe('Math');
  });

  // Empty message body must fail validation
  it('returns 400 when message text is empty', async () => {
    const res = await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: '' });

    expect(res.status).toBe(400);
  });

  // No token returns 401
  it('returns 401 when no Authorization header is provided', async () => {
    const res = await request(app).post('/api/chat/send').send({ text: 'Hello' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/chat/history/:sessionId', () => {
  let sessionId;

  beforeEach(async () => {
    const res = await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is algebra?' });
    sessionId = res.body.sessionId;
  });

  // Session owner receives their message history
  it('returns 200 with message list for the session owner', async () => {
    const res = await request(app)
      .get(`/api/chat/history/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  // History preserves the order (user message before AI message)
  it('returns messages sorted oldest-first (user message first)', async () => {
    const res = await request(app)
      .get(`/api/chat/history/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.data[0].sender).toBe('user');
  });

  // Non-existent session returns 404
  it('returns 404 for a session ID that does not exist', async () => {
    const res = await request(app)
      .get('/api/chat/history/nonexistent-session-xyz')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  // Another user cannot read someone else's session
  it('returns 404 when a different user tries to access the session', async () => {
    const otherReg = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const res = await request(app)
      .get(`/api/chat/history/${sessionId}`)
      .set('Authorization', `Bearer ${otherReg.body.token}`);

    expect(res.status).toBe(404);
  });

  // No token returns 401
  it('returns 401 when no token is provided', async () => {
    const res = await request(app).get(`/api/chat/history/${sessionId}`);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/chat/sessions', () => {
  // New user has zero sessions
  it('returns an empty sessions array for a brand-new user', async () => {
    const res = await request(app)
      .get('/api/chat/sessions')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.count).toBe(0);
  });

  // One session appears after the first message
  it('returns 1 session after sending the first message', async () => {
    await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Hello!' });

    const res = await request(app)
      .get('/api/chat/sessions')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.count).toBe(1);
    expect(res.body.data[0]).toHaveProperty('sessionId');
    expect(res.body.data[0]).toHaveProperty('messageCount');
  });

  // Sessions from another user are not visible
  it('does not expose sessions belonging to another user', async () => {
    await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Private message' });

    const other = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const res = await request(app)
      .get('/api/chat/sessions')
      .set('Authorization', `Bearer ${other.body.token}`);

    expect(res.body.count).toBe(0);
  });

  // No token returns 401
  it('returns 401 when no token is provided', async () => {
    const res = await request(app).get('/api/chat/sessions');
    expect(res.status).toBe(401);
  });
});
