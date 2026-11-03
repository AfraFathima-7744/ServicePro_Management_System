const Invoice = require("../models/Invoice");
const Payment = require("../models/Payment");
const Booking = require("../models/Booking");
const asyncHandler = require("../utils/asyncHandler");
const { getCustomerBookingIds, getBookingCustomerId } = require("../services/customerScope");

const round2 = (n) => Math.round(n * 100) / 100;

const invoicePopulate = {
  path: "booking",
  select: "bookingId quotation",
  populate: {
    path: "quotation",
    select: "quoteId request",
    populate: {
      path: "request",
      select: "service address",
      populate: { path: "service", select: "name" },
    },
  },
};

// @route GET /api/invoices/my
const getMyInvoices = asyncHandler(async (req, res) => {
  const bookingIds = await getCustomerBookingIds(req.user._id);
  const invoices = await Invoice.find({ booking: { $in: bookingIds } })
    .populate(invoicePopulate)
    .sort({ createdAt: -1 });

  const rows = await Payment.aggregate([
    { $match: { invoice: { $in: invoices.map((i) => i._id) } } },
    { $group: { _id: "$invoice", paid: { $sum: "$amount" } } },
  ]);
  const paid = Object.fromEntries(rows.map((r) => [String(r._id), r.paid]));

  const data = invoices.map((inv) => {
    const obj = inv.toObject();
    const p = paid[String(inv._id)] || 0;
    obj.amountPaid = round2(p);
    obj.balance = round2(inv.total - p);
    return obj;
  });

  res.json({ success: true, data });
});

// @route GET /api/invoices/:id  (owner customer or admin)
const getInvoiceForViewer = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }

  if (req.user.role === "customer") {
    const booking = await Booking.findById(invoice.booking).select("quotation");
    const owner = booking && (await getBookingCustomerId(booking));
    if (owner !== String(req.user._id)) {
      res.status(404);
      throw new Error("Invoice not found");
    }
  }

  await invoice.populate(invoicePopulate);
  const payments = await Payment.find({ invoice: invoice._id })
    .select("paymentNo date amount method referenceNo")
    .sort({ date: -1 });

  const paid = payments.reduce((sum, p) => sum + Math.round(p.amount * 100), 0) / 100;
  const data = invoice.toObject();
  data.amountPaid = round2(paid);
  data.balance = round2(invoice.total - paid);
  data.payments = payments;

  res.json({ success: true, data });
});

module.exports = { getMyInvoices, getInvoiceForViewer };