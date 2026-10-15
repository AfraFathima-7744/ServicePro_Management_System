const AuditLog = require("../models/AuditLog");
const asyncHandler = require("../utils/asyncHandler");

// @route GET /api/admin/audit-logs
const getAuditLogs = asyncHandler(async (req, res) => {
  const { module, user, action, from, to, page = 1, limit = 25 } = req.query;

  const filter = {};
  if (module) filter.module = module;
  if (user) filter.user = user;
  if (action) filter.action = action;
  if (from || to) {
    filter.timestamp = {};
    if (from) filter.timestamp.$gte = new Date(from);
    if (to) filter.timestamp.$lte = new Date(to);
  }

  const pageNum = Math.max(parseInt(page), 1);
  const limitNum = Math.min(parseInt(limit), 100); // cap to prevent huge pulls
  const skip = (pageNum - 1) * limitNum;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate("user", "firstName lastName email role")
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limitNum),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: logs,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

module.exports = { getAuditLogs };