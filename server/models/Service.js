const mongoose = require("mongoose");

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 200 },
    answer: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

const addOnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    coverImage: { type: String, default: "" },
    basePrice: { type: Number, required: true, min: 0 },
    discountable: { type: Boolean, default: false },
    maxDiscountPercent: { type: Number, default: 0, min: 0, max: 100 },
    durationHrs: { type: Number, required: true, min: 0 },
    durationLabel: { type: String, default: "", trim: true },
    requiredSkills: [{ type: String }],
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },

    // Service details page (PRD section 03)
    shortDescription: { type: String, default: "", trim: true, maxlength: 250 },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    features: [{ type: String }],
    excluded: [{ type: String }],
    prerequisites: [{ type: String }],
    toolsRequired: [{ type: String }],
    safetyPrecautions: [{ type: String }],
    faqs: [faqSchema],
    warranty: { type: String, default: "", trim: true, maxlength: 300 },
    addOns: [addOnSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Service", serviceSchema);