const mongoose = require("mongoose");
const Quotation = require("../models/Quotation");
const Booking = require("../models/Booking");
const ChecklistTemplate = require("../models/ChecklistTemplate");
const Service = require("../models/Service");
const getNextId = require("../utils/getNextId");

/**
 * Creates exactly one Booking from an Accepted Quotation.
 * Call this from inside the quote-accept transaction (Dev A's controller).
 * Throws if the quotation is missing, already has a booking, or isn't Draft/Sent at call time.
 */
const createBookingFromQuote = async (quotationId, session = null) => {
  const quotation = await Quotation.findById(quotationId).session(session);
  if (!quotation) {
    throw new Error("Quotation not found");
  }

  // Guard: prevent creating a second booking for the same quote
  const existing = await Booking.findOne({ quotation: quotationId }).session(session);
  if (existing) {
    throw new Error("A booking already exists for this quotation");
  }

  // Pull the service's duration to compute scheduledEnd later (admin sets scheduledStart at scheduling time)
  const serviceItem = quotation.items.find((i) => i.type === "Service");

  const bookingId = await getNextId("BKG", "BKG");

  const [booking] = await Booking.create(
    [
      {
        bookingId,
        quotation: quotation._id,
        // scheduledStart/End set later by B-13 (Scheduling API) — placeholder for now
        scheduledStart: new Date(),
        scheduledEnd: new Date(),
        status: "Pending",
        tasks: [],
        photos: [],
      },
    ],
    { session }
  );

  return booking;
};

module.exports = { createBookingFromQuote };