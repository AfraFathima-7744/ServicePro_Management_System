const Service = require("../models/Service");
const Category = require("../models/Category");
const asyncHandler = require("../utils/asyncHandler");

const fail = (res, code, message) => {
  res.status(code);
  throw new Error(message);
};

const TEXT_LIMITS = {
  name: 120,
  coverImage: 500,
  durationLabel: 60,
  shortDescription: 250,
  description: 2000,
  warranty: 300,
};

const LIST_FIELDS = {
  features: "Features",
  excluded: "Excluded items",
  prerequisites: "Prerequisites",
  toolsRequired: "Tools required",
  safetyPrecautions: "Safety precautions",
  requiredSkills: "Required skills",
};

const cleanText = (value, field, res) => {
  const text = String(value ?? "").trim();
  if (text.length > TEXT_LIMITS[field]) {
    fail(res, 400, `${field} must be ${TEXT_LIMITS[field]} characters or fewer.`);
  }
  return text;
};

const cleanList = (value, label, res) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) fail(res, 400, `${label} must be a list.`);

  const seen = new Set();
  const out = [];
  for (const raw of value) {
    const text = String(raw ?? "").trim();
    if (!text) continue;
    if (text.length > 200) fail(res, 400, `Each item in ${label} must be 200 characters or fewer.`);
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  if (out.length > 15) fail(res, 400, `${label} can have at most 15 items.`);
  return out;
};

const cleanFaqs = (value, res) => {
  if (!Array.isArray(value)) fail(res, 400, "FAQs must be a list.");
  const out = [];
  for (const f of value) {
    const question = String(f?.question ?? "").trim();
    const answer = String(f?.answer ?? "").trim();
    if (!question && !answer) continue;
    if (!question || !answer) fail(res, 400, "Every FAQ needs both a question and an answer.");
    if (question.length > 200 || answer.length > 1000)
      fail(res, 400, "An FAQ is too long (question 200, answer 1000 characters).");
    out.push({ question, answer });
  }
  if (out.length > 10) fail(res, 400, "At most 10 FAQs are allowed.");
  return out;
};

const cleanAddOns = (value, res) => {
  if (!Array.isArray(value)) fail(res, 400, "Add-ons must be a list.");
  const out = [];
  for (const a of value) {
    const name = String(a?.name ?? "").trim();
    if (!name && (a?.price === undefined || a?.price === "")) continue;
    const price = Number(a?.price);
    if (!name) fail(res, 400, "Every add-on needs a name.");
    if (!Number.isFinite(price) || price < 0) fail(res, 400, `Add-on "${name}" needs a price of 0 or more.`);
    out.push({ name, price });
  }
  if (out.length > 10) fail(res, 400, "At most 10 add-ons are allowed.");
  return out;
};

// Only whitelisted fields get through, and only the ones that were sent
const buildServicePayload = (body, res) => {
  const p = {};

  for (const field of Object.keys(TEXT_LIMITS)) {
    if (body[field] !== undefined) p[field] = cleanText(body[field], field, res);
  }
  if (p.name !== undefined && !p.name) fail(res, 400, "Service name is required.");

  if (body.category !== undefined) {
    if (!/^[a-f\d]{24}$/i.test(String(body.category))) fail(res, 400, "Choose a valid category.");
    p.category = body.category;
  }
  if (body.basePrice !== undefined) {
    const n = Number(body.basePrice);
    if (!Number.isFinite(n) || n < 0) fail(res, 400, "Base price must be 0 or more.");
    p.basePrice = n;
  }
  if (body.durationHrs !== undefined) {
    const n = Number(body.durationHrs);
    if (!Number.isFinite(n) || n <= 0) fail(res, 400, "Duration must be greater than 0 hours.");
    p.durationHrs = n;
  }
  if (body.discountable !== undefined) {
    p.discountable = body.discountable === true || body.discountable === "true";
  }
  if (body.maxDiscountPercent !== undefined) {
    const n = Number(body.maxDiscountPercent);
    if (!Number.isFinite(n) || n < 0 || n > 100)
      fail(res, 400, "Maximum discount must be between 0 and 100.");
    p.maxDiscountPercent = n;
  }
  if (body.status !== undefined) {
    if (!["Active", "Inactive"].includes(body.status)) fail(res, 400, "Status must be Active or Inactive.");
    p.status = body.status;
  }

  for (const [field, label] of Object.entries(LIST_FIELDS)) {
    const list = cleanList(body[field], label, res);
    if (list !== undefined) p[field] = list;
  }
  if (body.faqs !== undefined) p.faqs = cleanFaqs(body.faqs, res);
  if (body.addOns !== undefined) p.addOns = cleanAddOns(body.addOns, res);

  return p;
};

// Extra fields the customer pages expect (admin pages keep using `data`)
const forCustomer = (doc) => {
  const s = doc.toObject ? doc.toObject() : { ...doc };
  return {
    ...s,
    price: s.price ?? s.basePrice ?? 0,
    duration: s.duration || s.durationLabel || (s.durationHrs ? `${s.durationHrs} Hours` : "1 - 2 Hours"),
    image: s.image || s.coverImage || "",
    isActive: s.status !== "Inactive",
  };
};

// @route GET /api/services/categories (public)
const getServiceCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ status: { $ne: "Inactive" } })
    .select("_id name")
    .sort({ name: 1 })
    .lean();
  res.json({ success: true, count: categories.length, categories });
});

// @route GET /api/services (public, Active only)
const getServices = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
  const filter = { status: "Active" };
  if (category) filter.category = category;
  if (search) filter.name = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };

  const services = await Service.find(filter).populate("category", "name").sort({ name: 1 });
  const list = services.map(forCustomer);
  res.json({ success: true, data: services, services: list, count: list.length });
});

// @route GET /api/services/:id (public)
const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).populate("category", "name");
  if (!service || service.status !== "Active") fail(res, 404, "Service not found");
  res.json({ success: true, data: service, service: forCustomer(service) });
});

// @route GET /api/services/admin/all
const getServicesAdmin = asyncHandler(async (req, res) => {
  const services = await Service.find().populate("category", "name").sort({ name: 1 });
  res.json({ success: true, data: services });
});

// @route POST /api/services/admin
const createService = asyncHandler(async (req, res) => {
  const payload = buildServicePayload(req.body, res);
  const service = await Service.create(payload);
  res.status(201).json({ success: true, data: service });
});

// @route PUT /api/services/admin/:id
const updateService = asyncHandler(async (req, res) => {
  const payload = buildServicePayload(req.body, res);
  if (Object.keys(payload).length === 0) fail(res, 400, "No changes were sent.");

  const service = await Service.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  }).populate("category", "name");

  if (!service) fail(res, 404, "Service not found");
  res.json({ success: true, data: service });
});

// @route PATCH /api/services/admin/:id/status
const toggleServiceStatus = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) fail(res, 404, "Service not found");

  const status = service.status === "Active" ? "Inactive" : "Active";
  const updated = await Service.findByIdAndUpdate(req.params.id, { status }, { new: true });
  res.json({ success: true, data: updated });
});

module.exports = {
  getServices,
  getServiceById,
  getServiceCategories,
  getServicesAdmin,
  createService,
  updateService,
  toggleServiceStatus,
};