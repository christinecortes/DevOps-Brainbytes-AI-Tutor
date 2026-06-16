// Integration tests for GET /api/dashboard/stats.
// Verifies that KPIs, weekly buckets, and subject counts reflect real
// message/session data stored in the brainbytes_test MongoDB database.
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

describe('GET /api/dashboard/stats', () => {
  // Response must have the expected top-level shape
  it('returns 200 with kpis, weekly, subjectCounts, and sentimentCounts', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('kpis');
    expect(res.body).toHaveProperty('weekly');
    expect(res.body).toHaveProperty('subjectCounts');
    expect(res.body).toHaveProperty('sentimentCounts');
  });

  // KPIs must contain all required fields
  it('includes all expected KPI fields in the response', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    const { kpis } = res.body;
    expect(kpis).toHaveProperty('totalQuestions');
    expect(kpis).toHaveProperty('sessions');
    expect(kpis).toHaveProperty('favoriteSubject');
    expect(kpis).toHaveProperty('streak');
    expect(kpis).toHaveProperty('minutesStudiedToday');
    expect(kpis).toHaveProperty('minutesStudiedTotal');
  });

  // New user has zero questions
  it('returns totalQuestions 0 for a brand-new user with no chat history', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.kpis.totalQuestions).toBe(0);
    expect(res.body.kpis.sessions).toBe(0);
  });

  // Stats reflect data after one message is sent
  it('increments totalQuestions to 1 after sending one message', async () => {
    await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is algebra?' });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.kpis.totalQuestions).toBe(1);
    expect(res.body.kpis.sessions).toBe(1);
  });

  // Two messages in the same session still count as 1 session
  it('counts 1 session when two messages are sent in the same session', async () => {
    const first = await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is pi?' });

    await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Tell me more', sessionId: first.body.sessionId });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.kpis.sessions).toBe(1);
    expect(res.body.kpis.totalQuestions).toBe(2);
  });

  // Weekly array always has exactly 7 day buckets
  it('returns exactly 7 buckets in the weekly activity array', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.weekly).toHaveLength(7);
  });

  // Today's message increments the last weekly bucket count
  it("increments today's weekly bucket count after sending a message", async () => {
    await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is gravity?' });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);

    const todayBucket = res.body.weekly[6]; // last bucket is today
    expect(todayBucket.count).toBe(1);
  });

  // No token returns 401
  it('returns 401 when no Authorization header is provided', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.status).toBe(401);
  });

  // Stats are scoped to the requesting user only
  it("returns only the requesting user's stats, not data from other users", async () => {
    // Alice sends a message
    await request(app)
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'What is calculus?' });

    // Bob registers and checks his own stats
    const bob = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${bob.body.token}`);

    expect(res.body.kpis.totalQuestions).toBe(0);
  });
});
