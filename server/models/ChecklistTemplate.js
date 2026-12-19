const mongoose = require("mongoose");

const taskItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    essential: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const checklistTemplateSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    tasks: [taskItemSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("ChecklistTemplate", checklistTemplateSchema);