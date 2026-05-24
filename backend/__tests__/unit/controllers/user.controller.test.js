// Tests the user controller functions (getProfile, updateProfile) in isolation.
// The User model is mocked so no database connection is required.
jest.mock('../../../models/user.model.js');

const User = require('../../../models/user.model.js');
const { getProfile, updateProfile } = require('../../../controllers/user.controller');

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
  preferredSubjects: ['Math'],
  avatarEmoji: '🦊',
  dailyMinutesGoal: 30,
  studyGoals: 'Pass my exams',
  save: jest.fn().mockResolvedValue(true),
};

describe('getProfile', () => {
  // Found user returns 200 with their data
  it('returns 200 and the user object when the user exists', async () => {
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(fakeUser) });

    const req = { user: { id: fakeUser._id } };
    const res = mockRes();

    await getProfile(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, user: fakeUser })
    );
  });

  // Password field must not be exposed
  it('excludes the password field by calling .select("-password")', async () => {
    const selectMock = jest.fn().mockResolvedValue(fakeUser);
    User.findById.mockReturnValue({ select: selectMock });

    const req = { user: { id: fakeUser._id } };
    const res = mockRes();

    await getProfile(req, res);

    expect(selectMock).toHaveBeenCalledWith('-password');
  });

  // User not found returns 404
  it('returns 404 when no user is found for the given id', async () => {
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });

    const req = { user: { id: 'ghost-id' } };
    const res = mockRes();

    await getProfile(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false })
    );
  });

  // Database error returns 500
  it('returns 500 when findById throws an error', async () => {
    User.findById.mockReturnValue({ select: jest.fn().mockRejectedValue(new Error('DB error')) });

    const req = { user: { id: 'any-id' } };
    const res = mockRes();

    await getProfile(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('updateProfile', () => {
  // Successful name update persists and returns 200
  it('updates the name and returns 200 with the updated user', async () => {
    const user = { ...fakeUser, save: jest.fn().mockResolvedValue(true) };
    User.findById.mockResolvedValue(user);

    const req = { user: { id: user._id }, body: { name: 'Alice Updated' } };
    const res = mockRes();

    await updateProfile(req, res);

    expect(user.name).toBe('Alice Updated');
    expect(user.save).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  // avatarEmoji is updated when provided
  it('updates avatarEmoji when provided in the request body', async () => {
    const user = { ...fakeUser, save: jest.fn().mockResolvedValue(true) };
    User.findById.mockResolvedValue(user);

    const req = { user: { id: user._id }, body: { avatarEmoji: '🐼' } };
    const res = mockRes();

    await updateProfile(req, res);

    expect(user.avatarEmoji).toBe('🐼');
  });

  // dailyMinutesGoal is updated when provided
  it('updates dailyMinutesGoal when provided in the request body', async () => {
    const user = { ...fakeUser, save: jest.fn().mockResolvedValue(true) };
    User.findById.mockResolvedValue(user);

    const req = { user: { id: user._id }, body: { dailyMinutesGoal: 60 } };
    const res = mockRes();

    await updateProfile(req, res);

    expect(user.dailyMinutesGoal).toBe(60);
  });

  // studyGoals is updated when provided
  it('updates studyGoals when provided in the request body', async () => {
    const user = { ...fakeUser, save: jest.fn().mockResolvedValue(true) };
    User.findById.mockResolvedValue(user);

    const req = { user: { id: user._id }, body: { studyGoals: 'Ace my finals' } };
    const res = mockRes();

    await updateProfile(req, res);

    expect(user.studyGoals).toBe('Ace my finals');
  });

  // User not found returns 404
  it('returns 404 when the user does not exist', async () => {
    User.findById.mockResolvedValue(null);

    const req = { user: { id: 'ghost-id' }, body: { name: 'X' } };
    const res = mockRes();

    await updateProfile(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  // Database error returns 500
  it('returns 500 when a database error is thrown during update', async () => {
    User.findById.mockRejectedValue(new Error('DB failure'));

    const req = { user: { id: 'any-id' }, body: { name: 'Bob' } };
    const res = mockRes();

    await updateProfile(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
