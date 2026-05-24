// Tests the dashboard controller in isolation by mocking the dashboard model.
jest.mock('../../../models/dashboard.model.js');

const dashboardModel = require('../../../models/dashboard.model.js');
const { getStats } = require('../../../controllers/dashboard.controller');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

const FAKE_STATS = {
  kpis: {
    totalQuestions: 10,
    sessions: 2,
    favoriteSubject: 'Math',
    favoriteCount: 6,
    streak: 3,
    topicsExplored: 2,
    minutesStudiedToday: 5,
    minutesStudiedTotal: 42,
  },
  weekly: Array.from({ length: 7 }, (_, i) => ({ key: `day-${i}`, label: 'Mon', count: i })),
  subjectCounts: { Math: 6, Science: 4 },
  sentimentCounts: { Neutral: 8, Positive: 2 },
};

describe('getStats', () => {
  // Successful fetch returns 200 with complete stats spread into response
  it('returns 200 and the full stats object when the model succeeds', async () => {
    dashboardModel.getStatsForUser.mockResolvedValue(FAKE_STATS);

    const req = { user: { _id: 'user-id-123' } };
    const res = mockRes();

    await getStats(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        kpis: FAKE_STATS.kpis,
        weekly: FAKE_STATS.weekly,
      })
    );
  });

  // getStatsForUser must be called with the authenticated user's ID
  it('passes req.user._id to getStatsForUser', async () => {
    dashboardModel.getStatsForUser.mockResolvedValue(FAKE_STATS);

    const req = { user: { _id: 'user-id-123' } };
    const res = mockRes();

    await getStats(req, res);

    expect(dashboardModel.getStatsForUser).toHaveBeenCalledWith('user-id-123');
  });

  // Model error returns 500
  it('returns 500 when getStatsForUser throws an error', async () => {
    dashboardModel.getStatsForUser.mockRejectedValue(new Error('Aggregation failed'));

    const req = { user: { _id: 'user-id-123' } };
    const res = mockRes();

    await getStats(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false })
    );
  });
});
