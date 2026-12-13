const Quotation = require("../models/Quotation");
const Booking = require("../models/Booking");
const ServiceRequest = require("../models/ServiceRequest");
const getNextId = require("../utils/getNextId");

/**
 * Creates exactly one Pending booking from an accepted quotation.
 * The admin schedules it next (date, time, employee).
 */
const createBookingFromQuote = async (quotationId, session = null) => {
  const quotation = await Quotation.findById(quotationId).session(session);
  if (!quotation) throw new Error("Quotation not found");

  const existing = await Booking.findOne({ quotation: quotationId }).session(session);
  if (existing) throw new Error("A booking already exists for this quotation");

  const request = await ServiceRequest.findById(quotation.request).session(session);
  const bookingId = await getNextId("BKG", "BKG");

  const [booking] = await Booking.create(
    [
      {
        bookingId,
        quotation: quotation._id,
        customer: quotation.customer || request?.customer,
        service: quotation.service || request?.service,
        preferredDate: request?.preferredDate,
        preferredTime: request?.preferredTime,
        address: request?.address || "",
        notes: request?.description || "",
        status: "Pending",
        tasks: [],
        photos: [],
      },
    ],
    { session }
  );

  return booking;
};

let running = null;

const runSync = async () => {
  const accepted = await Quotation.find({ status: /^accepted$/i }).select("_id").lean();
  if (!accepted.length) return 0;

  const have = new Set(
    (await Booking.distinct("quotation", { quotation: { $in: accepted.map((q) => q._id) } })).map(String)
  );

  let created = 0;
  for (const q of accepted) {
    if (have.has(String(q._id))) continue;
    try {
      await createBookingFromQuote(q._id);
      created += 1;
    } catch (err) {
      console.error("Booking sync failed for quotation", String(q._id), err.message);
    }
  }
  return created;
};

// Only one sync runs at a time, so two page loads cannot create the same booking twice
const syncAcceptedQuotations = () => {
  if (!running) {
    running = runSync()
      .catch((err) => {
        console.error("Booking sync failed:", err.message);
        return 0;
      })
      .finally(() => {
        running = null;
      });
  }
  return running;
};

const backgroundJob = require("../utils/backgroundJob");
const kickBookingSync = backgroundJob(syncAcceptedQuotations, 10000, "booking sync");

module.exports = { createBookingFromQuote, syncAcceptedQuotations, kickBookingSync };