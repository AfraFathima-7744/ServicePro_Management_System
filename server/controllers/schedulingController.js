const Booking = require("../models/Booking");
const User = require("../models/User");
const ChecklistTemplate = require("../models/ChecklistTemplate");
const Service = require("../models/Service");
const Quotation = require("../models/Quotation");
const ServiceRequest = require("../models/ServiceRequest");
const asyncHandler = require("../utils/asyncHandler");
const logAction = require("../utils/logAction");

// @route PATCH /api/admin/bookings/:id/schedule
const scheduleBooking = asyncHandler(async (req, res) => {
  const { scheduledStart, scheduledEnd } = req.body;

  if (!scheduledStart || !scheduledEnd) {
    res.status(400);
    throw new Error("scheduledStart and scheduledEnd are required.");
  }
  if (new Date(scheduledEnd) <= new Date(scheduledStart)) {
    res.status(400);
    throw new Error("scheduledEnd must be after scheduledStart.");
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  booking.scheduledStart = scheduledStart;
  booking.scheduledEnd = scheduledEnd;
  if (booking.status === "Pending") booking.status = "Confirmed";
  await booking.save();

  res.json({ success: true, data: booking });
});

// @route PATCH /api/admin/bookings/:id/assign
const assignEmployee = asyncHandler(async (req, res) => {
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
  if (!booking.scheduledStart || !booking.scheduledEnd) {
    res.status(400);
    throw new Error("Schedule the booking (set date/time) before assigning an employee.");
  }

  const employee = await User.findById(employeeId);
  if (!employee || employee.role !== "employee") {
    res.status(404);
    throw new Error("Employee not found");
  }
  if (!employee.isActive) {
    res.status(400);
    throw new Error("Cannot assign a deactivated employee.");
  }

  // --- CONFLICT DETECTION ---
  // Find any OTHER booking for this same employee where time ranges overlap.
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
      `Conflict: this employee is already booked (${conflict.bookingId}) from ${new Date(conflict.scheduledStart).toLocaleString()} to ${new Date(conflict.scheduledEnd).toLocaleString()}.`
    );
  }

  // --- COPY SOP TASKS FROM THE CHECKLIST TEMPLATE ---
  const quotation = await Quotation.findById(booking.quotation);
  const serviceRequest = await ServiceRequest.findById(quotation.request);
  const service = await Service.findById(serviceRequest.service);
  const template = await ChecklistTemplate.findOne({ category: service.category });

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

  res.json({ success: true, data: booking });
});

module.exports = { scheduleBooking, assignEmployee };