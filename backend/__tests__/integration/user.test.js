// Integration tests for GET /api/users/profile and PUT /api/users/profile.
// Verifies that profile data (including the new persistence fields) round-trips
// correctly through the API to MongoDB and back.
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

describe('GET /api/users/profile', () => {
  // Authenticated request returns the user's profile
  it('returns 200 with the authenticated user profile', async () => {
    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('alice@example.com');
  });

  // Password must never be exposed
  it('does not include the password field in the response', async () => {
    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.user).not.toHaveProperty('password');
  });

  // No token returns 401
  it('returns 401 when no Authorization header is provided', async () => {
    const res = await request(app).get('/api/users/profile');
    expect(res.status).toBe(401);
  });

  // Invalid token returns 401
  it('returns 401 for a malformed or invalid token', async () => {
    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', 'Bearer this.is.invalid');
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/users/profile', () => {
  // Name update persists and is reflected on next GET
  it('persists an updated name to the database', async () => {
    await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Alice Updated' });

    const profile = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(profile.body.user.name).toBe('Alice Updated');
  });

  // avatarEmoji update persists
  it('persists an updated avatarEmoji to the database', async () => {
    await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarEmoji: '🐼' });

    const profile = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(profile.body.user.avatarEmoji).toBe('🐼');
  });

  // dailyMinutesGoal update persists
  it('persists an updated dailyMinutesGoal to the database', async () => {
    await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ dailyMinutesGoal: 45 });

    const profile = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(profile.body.user.dailyMinutesGoal).toBe(45);
  });

  // studyGoals update persists
  it('persists an updated studyGoals string to the database', async () => {
    const goals = 'Ace my Algebra midterms.';
    await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ studyGoals: goals });

    const profile = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(profile.body.user.studyGoals).toBe(goals);
  });

  // Validation: name shorter than 2 chars fails
  it('returns 400 when name is a single character', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'A' });

    expect(res.status).toBe(400);
  });

  // Validation: studyGoals over 240 chars fails
  it('returns 400 when studyGoals exceeds 240 characters', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ studyGoals: 'x'.repeat(241) });

    expect(res.status).toBe(400);
  });

  // No token returns 401
  it('returns 401 when no token is provided', async () => {
    const res = await request(app).put('/api/users/profile').send({ name: 'Bob' });
    expect(res.status).toBe(401);
  });
});
