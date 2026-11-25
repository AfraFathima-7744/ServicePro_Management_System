const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["employee_registration", "assignment_declined", "general"],
      default: "general",
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, default: "", trim: true, maxlength: 300 },
    link: { type: String, default: "", trim: true, maxlength: 200 },
    refId: { type: String, default: "" },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });
notificationSchema.index(
  { type: 1, refId: 1 },
  { unique: true, partialFilterExpression: { refId: { $type: "string", $gt: "" } } }
);

module.exports = mongoose.model("Notification", notificationSchema);