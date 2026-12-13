const Invoice = require("../models/Invoice");
const Payment = require("../models/Payment");
const asyncHandler = require("../utils/asyncHandler");
const getNextId = require("../utils/getNextId");
const logAction = require("../utils/logAction");
const servedByFor = require("../utils/servedBy");

const METHODS = ["Cash", "Bank Transfer", "Card Reference"];

const fail = (res, code, message) => {
  res.status(code);
  throw new Error(message);
};

const toCents = (n) => Math.round(Number(n) * 100);
const round2 = (n) => Math.round(n * 100) / 100;

const invoicePopulate = {
  path: "booking",
  select: "bookingId status quotation",
  populate: {
    path: "quotation",
    select: "quoteId request",
    populate: {
      path: "request",
      select: "customer service address",
      populate: [
        { path: "customer", select: "firstName lastName email phone" },
        { path: "service", select: "name" },
      ],
    },
  },
};

// the detail view also needs the employee who did the work
const detailPopulate = {
  path: "booking",
  select: "bookingId status quotation employee",
  populate: [invoicePopulate.populate, { path: "employee", select: "firstName lastName phone" }],
};

const paidTotals = async (invoiceIds) => {
  const rows = await Payment.aggregate([
    { $match: { invoice: { $in: invoiceIds } } },
    { $group: { _id: "$invoice", paid: { $sum: "$amount" } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.paid]));
};

const withMoney = (invoice, paid = 0) => {
  const obj = invoice.toObject();
  obj.amountPaid = round2(paid);
  obj.balance = round2(invoice.total - paid);
  return obj;
};

// @route GET /api/admin/invoices?status=
const getInvoices = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const invoices = await Invoice.find(filter).populate(invoicePopulate).sort({ createdAt: -1 });
  const paid = await paidTotals(invoices.map((i) => i._id));

  res.json({
    success: true,
    data: invoices.map((i) => withMoney(i, paid[String(i._id)] || 0)),
  });
});

// @route GET /api/admin/invoices/:id
const getInvoiceById = asyncHandler(async (req, res) => {
    const invoice = await Invoice.findById(req.params.id).populate(detailPopulate);
  if (!invoice) fail(res, 404, "Invoice not found");

  const payments = await Payment.find({ invoice: invoice._id })
    .populate("recordedBy", "firstName lastName")
    .sort({ date: -1, createdAt: -1 });

  const paid = payments.reduce((sum, p) => sum + toCents(p.amount), 0) / 100;
  const data = withMoney(invoice, paid);
  data.payments = payments;

    data.servedBy = await servedByFor(invoice.booking?.employee, { includePhone: true });

  res.json({ success: true, data });
});

// @route POST /api/admin/invoices/:id/payments
const recordPayment = asyncHandler(async (req, res) => {
  const { amount, method, referenceNo = "", date } = req.body;

  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) fail(res, 404, "Invoice not found");
  if (invoice.status === "Paid") fail(res, 400, "This invoice is already fully paid.");

  const amountNum = Number(amount);
  if (!Number.isFinite(amountNum) || amountNum <= 0)
    fail(res, 400, "Enter a payment amount greater than zero.");
  if (Math.abs(amountNum * 100 - Math.round(amountNum * 100)) > 1e-6)
    fail(res, 400, "The amount can have at most 2 decimal places.");
  if (!METHODS.includes(method)) fail(res, 400, `Payment method must be one of: ${METHODS.join(", ")}.`);

  const reference = String(referenceNo).trim();
  if (method !== "Cash" && reference.length < 3)
    fail(res, 400, "A reference number is required for bank transfers and card payments.");

  const paymentDate = date ? new Date(date) : new Date();
  if (Number.isNaN(paymentDate.getTime())) fail(res, 400, "Invalid payment date.");
  if (paymentDate.getTime() > Date.now() + 60 * 1000)
    fail(res, 400, "The payment date cannot be in the future.");

  const paidRows = await Payment.aggregate([
    { $match: { invoice: invoice._id } },
    { $group: { _id: null, paid: { $sum: "$amount" } } },
  ]);
  const paidCents = toCents(paidRows[0]?.paid || 0);
  const totalCents = toCents(invoice.total);
  const balanceCents = totalCents - paidCents;
  const amountCents = toCents(amountNum);

  if (amountCents > balanceCents) {
    fail(res, 400, `The amount exceeds the outstanding balance of ${(balanceCents / 100).toFixed(2)}.`);
  }

  const paymentNo = await getNextId("PAY", "PAY");
  const payment = await Payment.create({
    paymentNo,
    invoice: invoice._id,
    date: paymentDate,
    amount: amountCents / 100,
    method,
    referenceNo: reference,
    recordedBy: req.user._id,
  });

  const newPaidCents = paidCents + amountCents;
  const oldStatus = invoice.status;
  invoice.status = newPaidCents >= totalCents ? "Paid" : "Partially Paid";
  await invoice.save();

  await logAction({
    user: req.user._id,
    module: "Payments",
    recordId: payment.paymentNo,
    action: "Created",
    newValue: `${(amountCents / 100).toFixed(2)} via ${method} on ${invoice.invoiceNo}`,
  });

  if (oldStatus !== invoice.status) {
    await logAction({
      user: req.user._id,
      module: "Invoices",
      recordId: invoice.invoiceNo,
      action: "Status Change",
      oldValue: oldStatus,
      newValue: invoice.status,
    });
  }

  res.status(201).json({
    success: true,
    data: {
      payment,
      invoice: {
        _id: invoice._id,
        status: invoice.status,
        amountPaid: newPaidCents / 100,
        balance: (totalCents - newPaidCents) / 100,
      },
    },
  });
});

module.exports = { getInvoices, getInvoiceById, recordPayment };