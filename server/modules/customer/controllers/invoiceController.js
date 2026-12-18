const mongoose = require("mongoose");
const Invoice = require("../../../models/Invoice");
const Booking = require("../../../models/Booking");
const asyncHandler = require("../../../utils/asyncHandler");
const {
  populateInvoice,
  formatInvoicesWithPayments,
  formatInvoiceWithPayments,
} = require("../utils/invoiceHelper");
const { markActivityNotificationsRead } = require("./notificationController");

const myBookingIds = (userId) => Booking.find({ customer: userId }).distinct("_id");

const getMyInvoices = asyncHandler(async (req, res) => {
  const ids = await myBookingIds(req.user._id);
  const docs = await populateInvoice(Invoice.find({ booking: { $in: ids } }).sort({ createdAt: -1 }));
  const invoices = await formatInvoicesWithPayments(docs);
  res.json({ success: true, count: invoices.length, invoices });
});

const getInvoiceById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const ids = await myBookingIds(req.user._id);
  const doc = mongoose.Types.ObjectId.isValid(id)
    ? await populateInvoice(Invoice.findOne({ _id: id, booking: { $in: ids } }))
    : null;

  if (!doc) {
    res.status(404);
    throw new Error("Invoice not found");
  }

  const invoice = await formatInvoiceWithPayments(doc);
  await markActivityNotificationsRead(req.user._id, `/customer/invoices/${doc._id}`);
  res.json({ success: true, invoice });
});

module.exports = { getMyInvoices, getInvoiceById };