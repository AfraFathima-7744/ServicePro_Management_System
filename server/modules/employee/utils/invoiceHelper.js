const Booking = require("../../../models/Booking");
const Invoice = require("../../../models/Invoice");
const { createInvoiceFromBooking } = require("../../../services/invoiceService");

const createInvoiceForBooking = async (bookingId) => {
  const existing = await Invoice.findOne({ booking: bookingId });
  if (existing) return existing;

  const booking = await Booking.findById(bookingId).select("status").lean();
  if (!booking || !/^completed$/i.test(booking.status || "")) return null;

  try {
    return await createInvoiceFromBooking(bookingId);
  } catch (error) {
    // The background sync may have created it in the meantime
    const created = await Invoice.findOne({ booking: bookingId });
    if (created) return created;
    throw error;
  }
};

module.exports = { createInvoiceForBooking };