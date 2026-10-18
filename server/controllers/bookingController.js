const Booking = require("../models/Booking");
const asyncHandler = require("../utils/asyncHandler");

// @route GET /api/admin/bookings
const getBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const bookings = await Booking.find(filter)
    .populate({
      path: "quotation",
      select: "quoteId request",
    })
    .sort({ createdAt: -1 });

  res.json({ success: true, data: bookings });
});

// @route GET /api/admin/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("quotation");
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }
  res.json({ success: true, data: booking });
});

module.exports = { getBookings, getBookingById };