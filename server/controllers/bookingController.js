const Booking = require("../models/Booking");
const asyncHandler = require("../utils/asyncHandler");
const { kickBookingSync } = require("../services/bookingService");
const { buildProgress, getStoredPhoto } = require("../services/progressService");
const mongoose = require("mongoose");
const { getUnresolvedDeclines } = require("../services/declineService");
const CUSTOMER = "firstName lastName email phone";
const SERVICE = "name durationHrs requiredSkills category";
const categoryPopulate = { path: "category", select: "name" };
const { kickInvoiceSync } = require("../services/invoiceService");

const bookingPopulate = [
  {
    path: "quotation",
    select: "quoteId request customer service",
    populate: [
      {
        path: "request",
        select: "customer service preferredDate preferredTime address description",
        populate: [
          { path: "customer", select: CUSTOMER },
          { path: "service", select: SERVICE, populate: categoryPopulate },
        ],
      },
      { path: "customer", select: CUSTOMER, strictPopulate: false },
      { path: "service", select: SERVICE, populate: categoryPopulate, strictPopulate: false },
    ],
  },
  { path: "customer", select: CUSTOMER },
  { path: "service", select: SERVICE, populate: categoryPopulate },
  { path: "employee", select: "firstName lastName email phone skills isActive" },
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The screens read customer and service from booking.quotation.request.
// Bookings made by the customer flow keep them on the booking itself, so fill the gap here.
const withDisplayData = (doc) => {
  const b = doc.toJSON();
  const q = b.quotation && typeof b.quotation === "object" ? b.quotation : null;
  const r = q?.request && typeof q.request === "object" ? q.request : null;

  const customer = [b.customer, r?.customer, q?.customer].find((c) => c?.firstName) || null;
  const service = [b.service, r?.service, q?.service].find((s) => s?.name) || null;

  b.quotation = {
    ...(q || {}),
    quoteId: q?.quoteId || "",
    request: {
      ...(r || {}),
      customer,
      service,
      preferredDate: r?.preferredDate || b.preferredDate || null,
      preferredTime: r?.preferredTime || b.preferredTime || "",
      address: r?.address || b.address || "",
      description: r?.description || b.notes || "",
    },
  };
  return b;
};

// @route GET /api/admin/bookings
const getBookings = asyncHandler(async (req, res) => {
  kickBookingSync();
  kickInvoiceSync();

  const filter = {};
  if (req.query.status) {
    const words = String(req.query.status).trim().split(/[\s_-]+/).map(escapeRegex);
    filter.status = new RegExp(`^${words.join("[\\s_-]*")}$`, "i");
  }

  const bookings = await Booking.find(filter).populate(bookingPopulate).sort({ createdAt: -1 });
  res.json({ success: true, data: bookings.map(withDisplayData) });
});

// @route GET /api/admin/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(bookingPopulate);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }
  res.json({ success: true, data: withDisplayData(booking) });
});

// @route GET /api/admin/booking-progress/:id
const getBookingProgress = asyncHandler(async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    res.status(404);
    throw new Error("Booking not found");
  }
  const booking = await Booking.findById(req.params.id).populate("employee", "firstName lastName email phone");
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }
  res.json({ success: true, data: await buildProgress(booking) });
});

// @route GET /api/admin/booking-progress/:id/photo/:photoId
const getProgressPhoto = asyncHandler(async (req, res) => {
  const { id, photoId } = req.params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    res.status(404);
    throw new Error("Photo not found");
  }

  const stored = await getStoredPhoto(new mongoose.Types.ObjectId(id), photoId);
  if (!stored) {
    res.status(404);
    throw new Error("Photo not found");
  }

  const type = /^image\/(jpeg|png|webp|gif)$/.test(stored.contentType || "")
    ? stored.contentType
    : "image/jpeg";

  res.set({
    "Content-Type": type,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  res.send(stored.buffer);
});

// @route GET /api/admin/booking-progress/declined
const getDeclinedJobs = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getUnresolvedDeclines() });
});

module.exports = { getBookings, getBookingById, getBookingProgress, getProgressPhoto, getDeclinedJobs };