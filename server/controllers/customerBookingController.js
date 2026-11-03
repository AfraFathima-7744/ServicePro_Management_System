const Booking = require("../models/Booking");
const asyncHandler = require("../utils/asyncHandler");
const { getCustomerBookingIds, getBookingCustomerId } = require("../services/customerScope");

const customerBookingPopulate = [
  {
    path: "quotation",
    select: "quoteId request",
    populate: {
      path: "request",
      select: "service address preferredDate preferredTime",
      populate: { path: "service", select: "name" },
    },
  },
  { path: "employee", select: "firstName lastName phone" },
];

// @route GET /api/bookings/my
const getMyBookings = asyncHandler(async (req, res) => {
  const ids = await getCustomerBookingIds(req.user._id);
  const bookings = await Booking.find({ _id: { $in: ids } })
    .select("-notes")
    .populate(customerBookingPopulate)
    .sort({ createdAt: -1 });

  res.json({ success: true, data: bookings });
});

// @route GET /api/bookings/:id  (owner customer or admin)
const getBookingForViewer = asyncHandler(async (req, res) => {
  const raw = await Booking.findById(req.params.id).select("quotation");
  if (!raw) {
    res.status(404);
    throw new Error("Booking not found");
  }

  if (req.user.role === "customer") {
    const owner = await getBookingCustomerId(raw);
    if (owner !== String(req.user._id)) {
      res.status(404);
      throw new Error("Booking not found");
    }
  }

  const booking = await Booking.findById(req.params.id)
    .select(req.user.role === "admin" ? "" : "-notes")
    .populate(customerBookingPopulate);

  res.json({ success: true, data: booking });
});

module.exports = { getMyBookings, getBookingForViewer };