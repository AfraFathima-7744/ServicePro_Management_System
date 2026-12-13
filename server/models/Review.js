const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      sparse: true,
      unique: true,
    },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      set: (v) => (typeof v === "string" ? v.trim().toLowerCase() : v),
    },
    reviewedAt: { type: Date, default: null },

    // added for the admin moderation
    featured: { type: Boolean, default: false },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    moderationNote: { type: String, default: "", trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Review", reviewSchema);