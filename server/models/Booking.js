const mongoose = require("mongoose");

const STATUSES = ["Pending", "Confirmed", "Assigned", "In Progress", "Completed", "Cancelled"];
const norm = (v) => String(v ?? "").toLowerCase().replace(/[\s_-]+/g, "");

// "confirmed", "in_progress" -> "Confirmed", "In Progress"
const canonicalStatus = (value) => {
  if (typeof value !== "string") return value;
  return STATUSES.find((s) => norm(s) === norm(value)) || value;
};

const bookingTaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    essential: { type: Boolean, default: true },
    status: { type: String, enum: ["Pending", "In Progress", "Completed"], default: "Pending" },
    notes: { type: String, default: "" },
  },
  { _id: true }
);

const bookingPhotoSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Before", "During", "After"], required: true },
    url: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true },
    quotation: { type: mongoose.Schema.Types.ObjectId, ref: "Quotation" },

    // Saved by the customer flow (Dev A)
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service" },
    address: { type: String, default: "" },
    preferredDate: { type: Date },
    preferredTime: { type: String },
    confirmedAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, default: "" },
    customerSignedOff: { type: Boolean, default: false },
    signoffNote: { type: String, default: ""},
    customerSignedOffAt: { type: Date },

    // Saved by the employee flow (Dev C)
    serviceStartedAt: { type: Date },
    serviceCompletedAt: { type: Date },

    // Saved by the admin scheduling flow
    scheduledStart: { type: Date },
    scheduledEnd: { type: Date },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    status: {
      type: String,
      enum: STATUSES,
      default: "Pending",
      set: canonicalStatus,
      get: canonicalStatus,
    },
    tasks: [bookingTaskSchema],
    photos: [bookingPhotoSchema],
    signoff: { type: String, enum: ["Pending", "Signed Off", "Issue Flagged"], default: "Pending" },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

// A clear message instead of "scheduledStart is required"
bookingSchema.pre("validate", function () {
  const needsSchedule = ["Confirmed", "Assigned", "In Progress", "Completed"].includes(this.status);
  if (needsSchedule && (!this.scheduledStart || !this.scheduledEnd)) {
    this.invalidate("scheduledStart", "Schedule this booking (date and time) before going further.");
  }
});

// Copy the owner and visit details from the quotation and request
bookingSchema.pre("save", async function () {
  if (!this.quotation || (this.customer && this.service)) return;

  const quote = await mongoose.model("Quotation").findById(this.quotation).select("request customer service");
  if (!quote) return;
  const request = await mongoose
    .model("ServiceRequest")
    .findById(quote.request)
    .select("customer service address preferredDate preferredTime");

  this.customer ||= quote.customer || request?.customer;
  this.service ||= quote.service || request?.service;
  this.address ||= request?.address;
  this.preferredDate ||= request?.preferredDate;
  this.preferredTime ||= request?.preferredTime;
});

bookingSchema.set("toJSON", { getters: true });

module.exports = mongoose.model("Booking", bookingSchema);