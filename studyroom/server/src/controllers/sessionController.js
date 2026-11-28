const StudySession = require('../models/StudySession');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/sessions/me?page=1&limit=10  -> history + totals (aggregation)
exports.mySessions = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));

  const [sessions, total, stats] = await Promise.all([
    StudySession.find({ user: req.user._id })
      .sort({ endedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('room', 'name code'),
    StudySession.countDocuments({ user: req.user._id }),
    StudySession.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: null, totalMin: { $sum: '$durationMin' }, sessions: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    success: true,
    page, pages: Math.ceil(total / limit), total,
    totalHours: Math.round(((stats[0]?.totalMin || 0) / 60) * 100) / 100,
    sessions,
  });
});
