const Booking = require("../models/Booking");
const asyncHandler = require("../utils/asyncHandler");

const bookingPopulate = [
  {
    path: "quotation",
    select: "quoteId request",
    populate: {
      path: "request",
      select: "customer service preferredDate preferredTime address description",
      populate: [
        { path: "customer", select: "firstName lastName email phone" },
        { path: "service", select: "name durationHrs requiredSkills category" },
      ],
    },
  },
  { path: "employee", select: "firstName lastName email phone skills isActive" },
];

// @route GET /api/admin/bookings
const getBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const bookings = await Booking.find(filter).populate(bookingPopulate).sort({ createdAt: -1 });
  res.json({ success: true, data: bookings });
});

// @route GET /api/admin/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(bookingPopulate);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }
  res.json({ success: true, data: booking });
});

module.exports = { getBookings, getBookingById };