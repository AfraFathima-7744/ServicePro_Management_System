const ChecklistTemplate = require("../models/ChecklistTemplate");
const Category = require("../models/Category");
const asyncHandler = require("../utils/asyncHandler");

// @route GET /api/admin/checklist-templates
const getTemplates = asyncHandler(async (req, res) => {
  const templates = await ChecklistTemplate.find()
    .populate("category", "name")
    .sort({ createdAt: -1 });
  res.json({ success: true, data: templates });
});

// @route GET /api/admin/checklist-templates/category/:categoryId
const getTemplateByCategory = asyncHandler(async (req, res) => {
  const template = await ChecklistTemplate.findOne({
    category: req.params.categoryId,
  }).populate("category", "name");

  if (!template) {
    res.status(404);
    throw new Error("No checklist template found for this category");
  }
  res.json({ success: true, data: template });
});

// @route POST /api/admin/checklist-templates
const createTemplate = asyncHandler(async (req, res) => {
  const { category, tasks } = req.body;

  if (!category || !Array.isArray(tasks) || tasks.length === 0) {
    res.status(400);
    throw new Error("Category and at least one task are required.");
  }

  const categoryExists = await Category.findById(category);
  if (!categoryExists) {
    res.status(404);
    throw new Error("Category not found");
  }

  const existingTemplate = await ChecklistTemplate.findOne({ category });
  if (existingTemplate) {
    res.status(409);
    throw new Error("A checklist template already exists for this category. Edit it instead.");
  }

  const template = await ChecklistTemplate.create({
    category,
    tasks: tasks.map((t, i) => ({
      title: t.title,
      essential: t.essential !== undefined ? t.essential : true,
      order: t.order !== undefined ? t.order : i,
    })),
  });

  res.status(201).json({ success: true, data: template });
});

// @route PUT /api/admin/checklist-templates/:id
const updateTemplate = asyncHandler(async (req, res) => {
  const { tasks } = req.body;

  if (!Array.isArray(tasks) || tasks.length === 0) {
    res.status(400);
    throw new Error("At least one task is required.");
  }

  const template = await ChecklistTemplate.findByIdAndUpdate(
    req.params.id,
    {
      tasks: tasks.map((t, i) => ({
        title: t.title,
        essential: t.essential !== undefined ? t.essential : true,
        order: t.order !== undefined ? t.order : i,
      })),
    },
    { new: true, runValidators: true }
  ).populate("category", "name");

  if (!template) {
    res.status(404);
    throw new Error("Template not found");
  }

  res.json({ success: true, data: template });
});

module.exports = { getTemplates, getTemplateByCategory, createTemplate, updateTemplate };