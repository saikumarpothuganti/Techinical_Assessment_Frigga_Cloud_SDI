const asyncHandler = require('../utils/asyncHandler');
const { getDashboardStats, getRecentActivities } = require('../services/dashboardService');

const getStats = asyncHandler(async (req, res) => {
  const stats = await getDashboardStats(req.user);
  res.status(200).json({
    success: true,
    stats,
  });
});

const getRecentActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const activities = await getRecentActivities(req.user, limit);
  res.status(200).json({
    success: true,
    activities,
  });
});

module.exports = {
  getStats,
  getRecentActivity,
};
