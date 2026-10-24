const Invoice = require("../models/Invoice");
const asyncHandler = require("../utils/asyncHandler");

// @route GET /api/admin/invoices
const getInvoices = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const invoices = await Invoice.find(filter)
    .populate("booking", "bookingId status")
    .sort({ createdAt: -1 });

  res.json({ success: true, data: invoices });
});

// @route GET /api/admin/invoices/:id
const getInvoiceById = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id).populate("booking");
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }
  res.json({ success: true, data: invoice });
});

module.exports = { getInvoices, getInvoiceById };