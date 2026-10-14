const Service = require("../models/Service");
const asyncHandler = require("../utils/asyncHandler");

const getServices = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
  const filter = { status: "Active" };
  if (category) filter.category = category;
  if (search) filter.name = { $regex: search, $options: "i" };

  const services = await Service.find(filter).populate("category", "name").sort({ name: 1 });
  res.json({ success: true, data: services });
});

const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).populate("category", "name");
  if (!service || service.status !== "Active") {
    res.status(404);
    throw new Error("Service not found");
  }
  res.json({ success: true, data: service });
});

const getServicesAdmin = asyncHandler(async (req, res) => {
  const services = await Service.find().populate("category", "name").sort({ name: 1 });
  res.json({ success: true, data: services });
});

const createService = asyncHandler(async (req, res) => {
  const service = await Service.create(req.body);
  res.status(201).json({ success: true, data: service });
});

const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!service) {
    res.status(404);
    throw new Error("Service not found");
  }
  res.json({ success: true, data: service });
});

const toggleServiceStatus = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    res.status(404);
    throw new Error("Service not found");
  }
  service.status = service.status === "Active" ? "Inactive" : "Active";
  await service.save();
  res.json({ success: true, data: service });
});

module.exports = {
  getServices,
  getServiceById,
  getServicesAdmin,
  createService,
  updateService,
  toggleServiceStatus,
};