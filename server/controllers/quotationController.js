const Quotation = require("../models/Quotation");
const ServiceRequest = require("../models/ServiceRequest");
const asyncHandler = require("../utils/asyncHandler");
const getNextId = require("../utils/getNextId");
const logAction = require("../utils/logAction");

// @route POST /api/admin/quotations
const createQuotation = asyncHandler(async (req, res) => {
  const { request, items, discountPercent, taxPercent, validUntil, terms } = req.body;

  if (!request || !Array.isArray(items) || items.length === 0 || !validUntil) {
    res.status(400);
    throw new Error("Request, at least one item, and validUntil are required.");
  }

  const serviceRequest = await ServiceRequest.findById(request);
  if (!serviceRequest) {
    res.status(404);
    throw new Error("Service request not found");
  }

  const quoteId = await getNextId("QUO", "QUO");

  const quotation = await Quotation.create({
    quoteId,
    request,
    items,
    discountPercent: discountPercent || 0,
    taxPercent: taxPercent || 0,
    validUntil,
    terms: terms || "",
    status: "Draft",
  });

  await logAction({
    user: req.user._id,
    module: "Quotations",
    recordId: quotation.quoteId,
    action: "Created",
    newValue: "Draft",
  });

  res.status(201).json({ success: true, data: quotation });
});

// @route PUT /api/admin/quotations/:id (edit a Draft only)
const updateQuotation = asyncHandler(async (req, res) => {
  const quotation = await Quotation.findById(req.params.id);
  if (!quotation) {
    res.status(404);
    throw new Error("Quotation not found");
  }

  if (quotation.status !== "Draft") {
    res.status(400);
    throw new Error(`Cannot edit a quotation that is already "${quotation.status}". Only Draft quotes can be edited.`);
  }

  const { items, discountPercent, taxPercent, validUntil, terms } = req.body;
  if (items) quotation.items = items;
  if (discountPercent !== undefined) quotation.discountPercent = discountPercent;
  if (taxPercent !== undefined) quotation.taxPercent = taxPercent;
  if (validUntil) quotation.validUntil = validUntil;
  if (terms !== undefined) quotation.terms = terms;

  await quotation.save();
  res.json({ success: true, data: quotation });
});

// @route PATCH /api/admin/quotations/:id/send
const sendQuotation = asyncHandler(async (req, res) => {
  const quotation = await Quotation.findById(req.params.id);
  if (!quotation) {
    res.status(404);
    throw new Error("Quotation not found");
  }

  if (quotation.status !== "Draft") {
    res.status(400);
    throw new Error(`Cannot send a quotation that is "${quotation.status}". Only Draft quotes can be sent.`);
  }

  if (new Date(quotation.validUntil) < new Date()) {
    res.status(400);
    throw new Error("Cannot send a quotation with a validity date already in the past.");
  }

  quotation.status = "Sent";
  await quotation.save();

  // Mirror the request's status forward too (per your PRD's lifecycle table)
  await ServiceRequest.findByIdAndUpdate(quotation.request, { status: "quotation_sent" });

  await logAction({
    user: req.user._id,
    module: "Quotations",
    recordId: quotation.quoteId,
    action: "Status Change",
    oldValue: "Draft",
    newValue: "Sent",
  });

  res.json({ success: true, data: quotation });
});

// @route GET /api/admin/quotations
const getQuotations = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const quotations = await Quotation.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: quotations });
});

// @route GET /api/admin/quotations/:id
const getQuotationById = asyncHandler(async (req, res) => {
  const quotation = await Quotation.findById(req.params.id);
  if (!quotation) {
    res.status(404);
    throw new Error("Quotation not found");
  }
  res.json({ success: true, data: quotation });
});

module.exports = { createQuotation, updateQuotation, sendQuotation, getQuotations, getQuotationById };