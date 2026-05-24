// Tests the auth controller functions (register, login) in isolation.
// The User model and jsonwebtoken are fully mocked so no database is used.
jest.mock('../../../models/user.model.js');
jest.mock('jsonwebtoken');

const jwt = require('jsonwebtoken');
const User = require('../../../models/user.model.js');
const { register, login } = require('../../../controllers/auth.controller');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

const fakeUser = {
  _id: 'user-id-123',
  name: 'Alice',
  email: 'alice@test.com',
  preferredSubjects: [],
  avatarEmoji: '🦊',
  dailyMinutesGoal: 30,
  studyGoals: '',
};

beforeEach(() => {
  // Stable token for every test in this file
  jwt.sign.mockReturnValue('mock_token');
});

describe('register', () => {
  // Successful registration returns 201 with token and user
  it('returns 201 with token and user when registration succeeds', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue(fakeUser);

    const req = { body: { name: 'Alice', email: 'alice@test.com', password: 'pass123' } };
    const res = mockRes();

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, token: 'mock_token' })
    );
  });

  // Password should not be included in the response user object
  it('does not include password in the returned user object', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue(fakeUser);

    const req = { body: { name: 'Alice', email: 'alice@test.com', password: 'pass123' } };
    const res = mockRes();

    await register(req, res);

    const payload = res.json.mock.calls[0][0];
    expect(payload.user).not.toHaveProperty('password');
  });

  // Duplicate email returns 400
  it('returns 400 with "Email already registered" when email is taken', async () => {
    User.findOne.mockResolvedValue({ email: 'alice@test.com' });

    const req = { body: { name: 'Alice', email: 'alice@test.com', password: 'pass123' } };
    const res = mockRes();

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: 'Email already registered' })
    );
  });

  // Database error returns 500
  it('returns 500 when User.findOne throws an unexpected error', async () => {
    User.findOne.mockRejectedValue(new Error('DB connection lost'));

    const req = { body: { name: 'Alice', email: 'alice@test.com', password: 'pass123' } };
    const res = mockRes();

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });
});

describe('login', () => {
  // Valid credentials return 200 with token
  it('returns 200 with a token when credentials are correct', async () => {
    User.findOne.mockResolvedValue({
      ...fakeUser,
      comparePassword: jest.fn().mockResolvedValue(true),
    });

    const req = { body: { email: 'alice@test.com', password: 'pass123' } };
    const res = mockRes();

    await login(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, token: 'mock_token' })
    );
  });

  // Non-existent email returns 401
  it('returns 401 when no user is found for the given email', async () => {
    User.findOne.mockResolvedValue(null);

    const req = { body: { email: 'nobody@test.com', password: 'pass123' } };
    const res = mockRes();

    await login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Invalid credentials' })
    );
  });

  // Wrong password returns 401
  it('returns 401 with "Invalid credentials" when password does not match', async () => {
    User.findOne.mockResolvedValue({
      ...fakeUser,
      comparePassword: jest.fn().mockResolvedValue(false),
    });

    const req = { body: { email: 'alice@test.com', password: 'wrongpass' } };
    const res = mockRes();

    await login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Invalid credentials' })
    );
  });

  // Database error returns 500
  it('returns 500 when an unexpected database error occurs', async () => {
    User.findOne.mockRejectedValue(new Error('Network error'));

    const req = { body: { email: 'alice@test.com', password: 'pass123' } };
    const res = mockRes();

    await login(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
