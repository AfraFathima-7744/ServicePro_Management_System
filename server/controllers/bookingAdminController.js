const Booking = require("../models/Booking");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const logAction = require("../utils/logAction");
const { findConflict, getServiceForBooking, missingSkills } = require("../services/bookingRules");

const fail = (res, code, message) => {
  res.status(code);
  throw new Error(message);
};

// @route PATCH /api/admin/bookings/:id/reassign
const reassignEmployee = asyncHandler(async (req, res) => {
  const { employeeId } = req.body;
  if (!employeeId) fail(res, 400, "employeeId is required.");

  const booking = await Booking.findById(req.params.id);
  if (!booking) fail(res, 404, "Booking not found");

  if (!["Assigned", "In Progress"].includes(booking.status)) {
    fail(res, 400, `Cannot reassign a booking with status "${booking.status}".`);
  }
  if (String(booking.employee) === String(employeeId)) {
    fail(res, 400, "This employee is already assigned to the booking.");
  }

  const newEmployee = await User.findById(employeeId);
  if (!newEmployee || newEmployee.role !== "employee") fail(res, 404, "Employee not found");
  if (!newEmployee.isActive) fail(res, 400, "Cannot assign a deactivated employee.");

  const service = await getServiceForBooking(booking);
  const missing = missingSkills(service, newEmployee);
  if (missing.length) fail(res, 400, `This employee is missing required skills: ${missing.join(", ")}.`);

  const conflict = await findConflict(employeeId, booking._id, booking.scheduledStart, booking.scheduledEnd);
  if (conflict) {
    fail(res, 409, `Conflict: this employee is already booked (${conflict.bookingId}) during this time.`);
  }

  const oldEmployee = booking.employee;
  booking.employee = employeeId;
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
  const reason = String(req.body.reason || "").trim();
  if (reason.length < 5) fail(res, 400, "Please provide a cancellation reason (at least 5 characters).");

  const booking = await Booking.findById(req.params.id);
  if (!booking) fail(res, 404, "Booking not found");

  if (booking.status === "Completed") fail(res, 400, "Cannot cancel a booking that is already Completed.");
  if (booking.status === "Cancelled") fail(res, 400, "Booking is already cancelled.");

  const oldStatus = booking.status;
  booking.status = "Cancelled";
  booking.notes = `${booking.notes ? booking.notes + " | " : ""}Cancelled: ${reason}`;
  await booking.save();

  await logAction({
    user: req.user._id,
    module: "Bookings",
    recordId: booking.bookingId,
    action: "Status Change",
    oldValue: oldStatus,
    newValue: `Cancelled (${reason})`,
  });

  res.json({ success: true, data: booking });
});

// @route PATCH /api/admin/bookings/:id/status  (manual override - emergency use only)
const overrideStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const VALID = ["Pending", "Confirmed", "Assigned", "In Progress", "Completed", "Cancelled"];
  if (!VALID.includes(status)) fail(res, 400, `Invalid status. Must be one of: ${VALID.join(", ")}`);

  const booking = await Booking.findById(req.params.id);
  if (!booking) fail(res, 404, "Booking not found");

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