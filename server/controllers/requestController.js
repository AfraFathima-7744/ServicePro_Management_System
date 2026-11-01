const ServiceRequest = require("../models/ServiceRequest");
const asyncHandler = require("../utils/asyncHandler");
const logAction = require("../utils/logAction");

// @route GET /api/admin/requests?status=submitted
const getRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const requests = await ServiceRequest.find(filter)
    .populate("customer", "firstName lastName email phone")
    .populate("service", "name basePrice durationHrs")
    .sort({ createdAt: -1 });

  res.json({ success: true, data: requests });
});

// @route GET /api/admin/requests/:id
const getRequestById = asyncHandler(async (req, res) => {
  const request = await ServiceRequest.findById(req.params.id)
    .populate("customer", "firstName lastName email phone")
    .populate("service", "name basePrice durationHrs category");

  if (!request) {
    res.status(404);
    throw new Error("Request not found");
  }
  res.json({ success: true, data: request });
});

// Only these transitions are valid from the admin review screen
const ALLOWED_TRANSITIONS = {
  submitted: ["under_review", "cancelled"],
  under_review: ["cancelled"], // moving to quotation_sent happens automatically when a quote is created (B-09), not here
};

// @route PATCH /api/admin/requests/:id/status
const updateRequestStatus = asyncHandler(async (req, res) => {
  const { status, cancellationReason } = req.body;

  const request = await ServiceRequest.findById(req.params.id);
  if (!request) {
    res.status(404);
    throw new Error("Request not found");

      if (status === "cancelled" && !String(cancellationReason || "").trim()) {
    res.status(400);
    throw new Error("Please provide a cancellation reason.");
  }
  }

  const allowed = ALLOWED_TRANSITIONS[request.status] || [];
  if (!allowed.includes(status)) {
    res.status(400);
    throw new Error(
      `Cannot change status from "${request.status}" to "${status}". Allowed: ${allowed.join(", ") || "none"}.`
    );
  }

  const oldStatus = request.status;
  request.status = status;
  if (status === "cancelled" && cancellationReason) {
    request.cancellationReason = cancellationReason;
  }
  await request.save();

  await logAction({
    user: req.user._id,
    module: "Requests",
    recordId: request._id.toString(),
    action: "Status Change",
    oldValue: oldStatus,
    newValue: status,
  });

  res.json({ success: true, data: request });
});

module.exports = { getRequests, getRequestById, updateRequestStatus };