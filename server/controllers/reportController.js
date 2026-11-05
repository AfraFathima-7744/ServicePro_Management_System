const asyncHandler = require("../utils/asyncHandler");
const reports = require("../services/reportService");

// @route GET /api/admin/reports/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await reports.getDashboard() });
});

// @route GET /api/admin/reports/:type   (customers | services | staff | finance)
const getReport = asyncHandler(async (req, res) => {
  const handlers = {
    customers: reports.getCustomerReport,
    services: reports.getServiceReport,
    staff: reports.getStaffReport,
    finance: reports.getFinanceReport,
  };

  const handler = handlers[req.params.type];
  if (!handler) {
    res.status(404);
    throw new Error("Unknown report. Use customers, services, staff or finance.");
  }

  res.json({ success: true, data: await handler() });
});

module.exports = { getDashboard, getReport };