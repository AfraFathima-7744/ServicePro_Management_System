const Quotation = require("../models/Quotation");
const ServiceRequest = require("../models/ServiceRequest");
const Service = require("../models/Service");
const asyncHandler = require("../utils/asyncHandler");
const getNextId = require("../utils/getNextId");
const logAction = require("../utils/logAction");

const ACTIVE_STATUSES = ["Draft", "Sent", "Accepted"];

const fail = (res, code, message) => {
  res.status(code);
  throw new Error(message);
};

const cleanQuoteInput = async (body, serviceRequest, res) => {
  const { items, discountPercent = 0, taxPercent = 0, validUntil, terms = "" } = body;

  if (!Array.isArray(items) || items.length === 0) {
    fail(res, 400, "Add at least one item to the quotation.");
  }

  const cleanItems = items.map((it, i) => {
    const description = String(it?.description || "").trim();
    const qty = Number(it?.qty);
    const unitPrice = Number(it?.unitPrice);
    if (!["Service", "Add-on"].includes(it?.type)) fail(res, 400, `Item ${i + 1}: invalid type.`);
    if (!description) fail(res, 400, `Item ${i + 1}: description is required.`);
    if (!Number.isInteger(qty) || qty < 1)
      fail(res, 400, `Item ${i + 1}: quantity must be a whole number of at least 1.`);
    if (!Number.isFinite(unitPrice) || unitPrice < 0)
      fail(res, 400, `Item ${i + 1}: unit price must be 0 or more.`);
    return { type: it.type, description, qty, unitPrice };
  });

  if (!cleanItems.some((i) => i.type === "Service")) {
    fail(res, 400, "Include at least one Service item.");
  }

  const discount = Number(discountPercent);
  const tax = Number(taxPercent);
  if (!Number.isFinite(discount) || discount < 0 || discount > 100)
    fail(res, 400, "Discount must be between 0 and 100.");
  if (!Number.isFinite(tax) || tax < 0 || tax > 100)
    fail(res, 400, "Tax must be between 0 and 100.");

  const service = await Service.findById(serviceRequest.service);
  const maxDiscount = service?.discountable ? service.maxDiscountPercent || 0 : 0;
  if (discount > maxDiscount) {
    fail(
      res,
      400,
      maxDiscount === 0
        ? "Discounts are not allowed for this service."
        : `Discount cannot exceed ${maxDiscount}% for this service.`
    );
  }

  const expiry = new Date(validUntil);
  if (!validUntil || Number.isNaN(expiry.getTime()))
    fail(res, 400, "A valid expiry date is required.");
  if (expiry <= new Date()) fail(res, 400, "The expiry date must be in the future.");

  const subtotal = cleanItems.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  if (subtotal <= 0) fail(res, 400, "The quotation total must be greater than zero.");

  return {
    items: cleanItems,
    discountPercent: discount,
    taxPercent: tax,
    validUntil: expiry,
    terms: String(terms).trim().slice(0, 1000),
  };
};

// @route POST /api/admin/quotations
const createQuotation = asyncHandler(async (req, res) => {
  const { request } = req.body;
  if (!request) fail(res, 400, "A service request is required.");

  const serviceRequest = await ServiceRequest.findById(request);
  if (!serviceRequest) fail(res, 404, "Service request not found");

  if (!["under_review", "quotation_sent"].includes(serviceRequest.status)) {
    fail(res, 400, "Start the review of this request before creating a quotation.");
  }

  const existing = await Quotation.findOne({ request, status: { $in: ACTIVE_STATUSES } });
  if (existing) {
    fail(res, 409, `This request already has an active quotation (${existing.quoteId}).`);
  }

  const data = await cleanQuoteInput(req.body, serviceRequest, res);
  const quoteId = await getNextId("QUO", "QUO");

  const quotation = await Quotation.create({ quoteId, request, ...data, status: "Draft" });

  await logAction({
    user: req.user._id,
    module: "Quotations",
    recordId: quotation.quoteId,
    action: "Created",
    newValue: "Draft",
  });

  res.status(201).json({ success: true, data: quotation });
});

// @route PUT /api/admin/quotations/:id  (Draft only)
const updateQuotation = asyncHandler(async (req, res) => {
  const quotation = await Quotation.findById(req.params.id);
  if (!quotation) fail(res, 404, "Quotation not found");

  if (quotation.status !== "Draft") {
    fail(
      res,
      400,
      `Cannot edit a quotation that is already "${quotation.status}". Only Draft quotes can be edited.`
    );
  }

  const serviceRequest = await ServiceRequest.findById(quotation.request);
  if (!serviceRequest) fail(res, 404, "The service request for this quotation no longer exists.");

  const data = await cleanQuoteInput(req.body, serviceRequest, res);
  Object.assign(quotation, data);
  await quotation.save();

  await logAction({
    user: req.user._id,
    module: "Quotations",
    recordId: quotation.quoteId,
    action: "Updated",
  });

  res.json({ success: true, data: quotation });
});

// @route PATCH /api/admin/quotations/:id/send
const sendQuotation = asyncHandler(async (req, res) => {
  const quotation = await Quotation.findById(req.params.id);
  if (!quotation) fail(res, 404, "Quotation not found");

  if (quotation.status !== "Draft") {
    fail(
      res,
      400,
      `Cannot send a quotation that is "${quotation.status}". Only Draft quotes can be sent.`
    );
  }

  if (new Date(quotation.validUntil) < new Date()) {
    fail(res, 400, "Cannot send a quotation with a validity date already in the past.");
  }

  quotation.status = "Sent";
  await quotation.save();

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

// @route GET /api/admin/quotations?status=&request=
const getQuotations = asyncHandler(async (req, res) => {
  const { status, request } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (request) filter.request = request;

  const quotations = await Quotation.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: quotations });
});

// @route GET /api/admin/quotations/:id
const getQuotationById = asyncHandler(async (req, res) => {
  const quotation = await Quotation.findById(req.params.id);
  if (!quotation) fail(res, 404, "Quotation not found");
  res.json({ success: true, data: quotation });
});

module.exports = {
  createQuotation,
  updateQuotation,
  sendQuotation,
  getQuotations,
  getQuotationById,
};