const dashboardModel = require('../models/dashboard.model.js');

// GET STATS FOR CURRENT USER
const getStats = async (req, res) => {
  try {
    const stats = await dashboardModel.getStatsForUser(req.user._id);

    return res.status(200).json({
      success: true,
      ...stats,
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
    });
  }
};

module.exports = {
  getStats,
};
