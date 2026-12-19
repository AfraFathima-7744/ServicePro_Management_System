const Booking = require("../models/Booking");
const User = require("../models/User");
const ChecklistTemplate = require("../models/ChecklistTemplate");
const asyncHandler = require("../utils/asyncHandler");
const logAction = require("../utils/logAction");
const { findConflict, getServiceForBooking, missingSkills } = require("../services/bookingRules");

const fail = (res, code, message) => {
  res.status(code);
  throw new Error(message);
};

const formatSlot = (b) =>
  `${new Date(b.scheduledStart).toLocaleString()} to ${new Date(b.scheduledEnd).toLocaleString()}`;

// @route PATCH /api/admin/bookings/:id/schedule
const scheduleBooking = asyncHandler(async (req, res) => {
  const start = new Date(req.body.scheduledStart);
  const end = new Date(req.body.scheduledEnd);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()))
    fail(res, 400, "scheduledStart and scheduledEnd are required.");
  if (end <= start) fail(res, 400, "The end time must be after the start time.");
  if (start < new Date()) fail(res, 400, "The booking must start in the future.");

  const booking = await Booking.findById(req.params.id);
  if (!booking) fail(res, 404, "Booking not found");

  if (["In Progress", "Completed", "Cancelled"].includes(booking.status)) {
    fail(res, 400, `A booking that is "${booking.status}" cannot be rescheduled.`);
  }

  if (booking.employee) {
    const conflict = await findConflict(booking.employee, booking._id, start, end);
    if (conflict) {
      fail(
        res,
        409,
        `Conflict: the assigned employee is already booked (${conflict.bookingId}) from ${formatSlot(conflict)}.`
      );
    }
  }

  const wasPending = booking.status === "Pending";
  const oldValue = wasPending ? "Unscheduled" : formatSlot(booking);

  booking.scheduledStart = start;
  booking.scheduledEnd = end;
  if (wasPending) booking.status = "Confirmed";
  await booking.save();

  await logAction({
    user: req.user._id,
    module: "Bookings",
    recordId: booking.bookingId,
    action: wasPending ? "Scheduled" : "Rescheduled",
    oldValue,
    newValue: formatSlot(booking),
  });

  res.json({ success: true, data: booking });
});

// @route PATCH /api/admin/bookings/:id/assign
const assignEmployee = asyncHandler(async (req, res) => {
  const { employeeId } = req.body;
  if (!employeeId) fail(res, 400, "employeeId is required.");

  const booking = await Booking.findById(req.params.id);
  if (!booking) fail(res, 404, "Booking not found");

  if (booking.status !== "Confirmed") {
    fail(
      res,
      400,
      booking.status === "Pending"
        ? "Schedule the booking (set date and time) before assigning an employee."
        : `Cannot assign an employee to a booking that is "${booking.status}". Use reassign for assigned bookings.`
    );
  }

  const employee = await User.findById(employeeId);
  if (!employee || employee.role !== "employee") fail(res, 404, "Employee not found");
  if (!employee.isActive) fail(res, 400, "Cannot assign a deactivated employee.");

  const service = await getServiceForBooking(booking);
  const missing = missingSkills(service, employee);
  if (missing.length) fail(res, 400, `This employee is missing required skills: ${missing.join(", ")}.`);

  const conflict = await findConflict(employeeId, booking._id, booking.scheduledStart, booking.scheduledEnd);
  if (conflict) {
    fail(
      res,
      409,
      `Conflict: this employee is already booked (${conflict.bookingId}) from ${formatSlot(conflict)}.`
    );
  }

  const template = service ? await ChecklistTemplate.findOne({ category: service.category }) : null;

  booking.employee = employeeId;
  booking.status = "Assigned";
  if (template) {
    booking.tasks = template.tasks.map((t) => ({
      title: t.title,
      essential: t.essential,
      status: "Pending",
      notes: "",
    }));
  }
  await booking.save();

  await logAction({
    user: req.user._id,
    module: "Bookings",
    recordId: booking.bookingId,
    action: "Employee Assigned",
    newValue: `${employee.firstName} ${employee.lastName}`,
  });

  res.json({
    success: true,
    data: booking,
    warning: template
      ? undefined
      : "No SOP checklist exists for this service category, so the employee will have no checklist tasks.",
  });
});

module.exports = { scheduleBooking, assignEmployee };