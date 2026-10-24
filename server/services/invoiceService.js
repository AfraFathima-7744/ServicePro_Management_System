const Booking = require("../models/Booking");
const Quotation = require("../models/Quotation");
const Invoice = require("../models/Invoice");
const getNextId = require("../utils/getNextId");

/**
 * Creates exactly one Invoice from a Completed Booking.
 * Call this from inside the completion-gate flow (Dev A's controller),
 * only after confirming all essential tasks + required photos are done.
 * Totals are FROZEN at creation time — they do not recalculate if the quote changes later.
 */
const createInvoiceFromBooking = async (bookingId, session = null) => {
  const booking = await Booking.findById(bookingId).session(session);
  if (!booking) {
    throw new Error("Booking not found");
  }

  // Guard: prevent creating a second invoice for the same booking
  const existing = await Invoice.findOne({ booking: bookingId }).session(session);
  if (existing) {
    throw new Error("An invoice already exists for this booking");
  }

  const quotation = await Quotation.findById(booking.quotation).session(session);
  if (!quotation) {
    throw new Error("Quotation not found for this booking");
  }

  // Freeze the numbers NOW, from the quotation's virtual calculations
  const subtotal = quotation.subtotal;
  const discount = quotation.discountAmount;
  const tax = quotation.taxAmount;
  const total = quotation.total;

  const invoiceNo = await getNextId("INV", "INV");

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 14); // 14-day payment terms, adjust if your PRD specifies otherwise

  const [invoice] = await Invoice.create(
    [
      {
        invoiceNo,
        booking: booking._id,
        items: quotation.items.map((i) => ({
          description: i.description,
          qty: i.qty,
          unitPrice: i.unitPrice,
        })),
        subtotal,
        discount,
        tax,
        total,
        dueDate,
        status: "Unpaid",
      },
    ],
    { session }
  );

  return invoice;
};

module.exports = { createInvoiceFromBooking };