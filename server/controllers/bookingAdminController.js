const Booking = require("../models/Booking");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const logAction = require("../utils/logAction");

// @route PATCH /api/admin/bookings/:id/reassign
const reassignEmployee = asyncHandler(async (req, res) => {
  const { employeeId } = req.body;

  if (!employeeId) {
    res.status(400);
    throw new Error("employeeId is required.");
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }
  if (!["Assigned", "In Progress"].includes(booking.status)) {
    res.status(400);
    throw new Error(`Cannot reassign a booking with status "${booking.status}".`);
  }

  const newEmployee = await User.findById(employeeId);
  if (!newEmployee || newEmployee.role !== "employee") {
    res.status(404);
    throw new Error("Employee not found");
  }
  if (!newEmployee.isActive) {
    res.status(400);
    throw new Error("Cannot assign a deactivated employee.");
  }

  // Same conflict check as initial assignment
  const conflict = await Booking.findOne({
    _id: { $ne: booking._id },
    employee: employeeId,
    status: { $in: ["Confirmed", "Assigned", "In Progress"] },
    scheduledStart: { $lt: booking.scheduledEnd },
    scheduledEnd: { $gt: booking.scheduledStart },
  });
  if (conflict) {
    res.status(409);
    throw new Error(
      `Conflict: this employee is already booked (${conflict.bookingId}) during this time.`
    );
  }

  const oldEmployee = booking.employee;
  booking.employee = employeeId;
  // Reset task progress is NOT done here — tasks stay as-is, new employee continues the same checklist
  await booking.save();

  await logAction({
    user: req.user._id,
    module: "Bookings",
    recordId: booking.bookingId,
    action: "Reassigned",
    oldValue: oldEmployee ? oldEmployee.toString() : "none",
    newValue: `${newEmployee.firstName} ${newEmployee.lastName}`,
  });

  res.json({ success: true, data: booking });
});

// @route PATCH /api/admin/bookings/:id/cancel
const cancelBooking = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }
  if (booking.status === "Completed") {
    res.status(400);
    throw new Error("Cannot cancel a booking that is already Completed.");
  }
  if (booking.status === "Cancelled") {
    res.status(400);
    throw new Error("Booking is already cancelled.");
  }

  const oldStatus = booking.status;
  booking.status = "Cancelled";
  if (reason) booking.notes = `${booking.notes ? booking.notes + " | " : ""}Cancelled: ${reason}`;
  await booking.save();

  await logAction({
    user: req.user._id,
    module: "Bookings",
    recordId: booking.bookingId,
    action: "Status Change",
    oldValue: oldStatus,
    newValue: "Cancelled",
  });

  res.json({ success: true, data: booking });
});

// @route PATCH /api/admin/bookings/:id/status (manual override - use sparingly)
const overrideStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const VALID_STATUSES = ["Pending", "Confirmed", "Assigned", "In Progress", "Completed", "Cancelled"];
  if (!VALID_STATUSES.includes(status)) {
    res.status(400);
    throw new Error(`Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`);
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  const oldStatus = booking.status;
  booking.status = status;
  await booking.save();

  await logAction({
    user: req.user._id,
    module: "Bookings",
    recordId: booking.bookingId,
    action: "Manual Status Override",
    oldValue: oldStatus,
    newValue: status,
  });

  res.json({ success: true, data: booking });
});

module.exports = { reassignEmployee, cancelBooking, overrideStatus };