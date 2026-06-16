// Integration tests for POST /api/auth/register and POST /api/auth/login.
// Exercises the full request → controller → MongoDB → response cycle
// against the brainbytes_test database.
const request = require('supertest');
const app = require('../../app');
const { clearCollections } = require('../helpers/db');

beforeEach(async () => {
  await clearCollections();
});

const VALID_USER = { name: 'Alice', email: 'alice@example.com', password: 'Password123!' };

describe('POST /api/auth/register', () => {
  // Successful registration returns 201 with token and user shape
  it('returns 201 with a JWT token and user object on valid input', async () => {
    const res = await request(app).post('/api/auth/register').send(VALID_USER);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe(VALID_USER.email);
  });

  // Password must not appear in the response
  it('does not expose the password in the response user object', async () => {
    const res = await request(app).post('/api/auth/register').send(VALID_USER);
    expect(res.body.user).not.toHaveProperty('password');
  });

  // Persistence fields (avatarEmoji, dailyMinutesGoal, studyGoals) are returned
  it('includes avatarEmoji, dailyMinutesGoal, and studyGoals in the response', async () => {
    const res = await request(app).post('/api/auth/register').send(VALID_USER);
    expect(res.body.user).toHaveProperty('avatarEmoji');
    expect(res.body.user).toHaveProperty('dailyMinutesGoal');
    expect(res.body.user).toHaveProperty('studyGoals');
  });

  // Duplicate email returns 400
  it('returns 400 when the same email is registered a second time', async () => {
    await request(app).post('/api/auth/register').send(VALID_USER);
    const res = await request(app).post('/api/auth/register').send(VALID_USER);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already registered/i);
  });

  // Validation: missing name
  it('returns 400 when name is absent', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(res.status).toBe(400);
  });

  // Validation: malformed email
  it('returns 400 when email is not a valid address', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'not-an-email',
      password: 'password123',
    });
    expect(res.status).toBe(400);
  });

  // Validation: short password
  it('returns 400 when password is shorter than 8 characters', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'abc',
    });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(VALID_USER);
  });

  // Valid credentials return 200 with token
  it('returns 200 with a JWT token on correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: VALID_USER.email,
      password: VALID_USER.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
  });

  // Wrong password returns 401
  it('returns 401 when the password is incorrect', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: VALID_USER.email,
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // Unknown email returns 401
  it('returns 401 when no account exists for the email', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'password123',
    });
    expect(res.status).toBe(401);
  });

  // Validation: missing email
  it('returns 400 when email is absent', async () => {
    const res = await request(app).post('/api/auth/login').send({ password: 'password123' });
    expect(res.status).toBe(400);
  });
});
