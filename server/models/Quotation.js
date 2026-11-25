const mongoose = require("mongoose");

const STATUSES = ["Draft", "Sent", "Accepted", "Rejected", "Expired"];

// Dev A's customer portal writes pending / accepted / rejected / expired
const ALIASES = { pending: "Sent" };

const canonicalStatus = (value) => {
  if (typeof value !== "string") return value;
  const key = value.toLowerCase().replace(/[\s_-]+/g, "");
  if (ALIASES[key]) return ALIASES[key];
  return STATUSES.find((s) => s.toLowerCase() === key) || value;
};

const quoteItemSchema = new mongoose.Schema(
  {
    type: { type: String, default: "Service" },
    description: { type: String, default: "" },
    qty: { type: Number, default: 1, min: 0 },
    unitPrice: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    quoteId: { type: String, required: true, unique: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceRequest", required: true },
    items: [quoteItemSchema],
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    taxPercent: { type: Number, default: 0, min: 0 },
    validUntil: { type: Date, required: true },
    terms: { type: String, default: "" },
    status: {
      type: String,
      enum: STATUSES,
      default: "Draft",
      set: canonicalStatus,
      get: canonicalStatus,
    },

    // Fields the customer portal (Dev A) reads and writes
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service" },
    amount: { type: Number, default: 0, min: 0 },
    description: { type: String, default: "" },
    respondedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const sumItems = (doc) =>
  (doc.items || []).reduce((sum, item) => sum + (item.qty || 0) * (item.unitPrice || 0), 0);

quotationSchema.virtual("subtotal").get(function () {
  return sumItems(this);
});
quotationSchema.virtual("discountAmount").get(function () {
  return (this.subtotal * (this.discountPercent || 0)) / 100;
});
quotationSchema.virtual("taxAmount").get(function () {
  return ((this.subtotal - this.discountAmount) * (this.taxPercent || 0)) / 100;
});
// Quotes without line items (Dev A's flat format) use their stored amount
quotationSchema.virtual("total").get(function () {
  if (!this.items || this.items.length === 0) return this.amount || 0;
  return this.subtotal - this.discountAmount + this.taxAmount;
});

quotationSchema.pre("save", async function () {
  if (this.items && this.items.length) {
    this.amount = Math.round(this.total * 100) / 100;
  }

  // Draft quotes stay private, so only sent ones are linked to the customer
  if (this.status !== "Draft" && this.request && (!this.customer || !this.service)) {
    const request = await mongoose.model("ServiceRequest").findById(this.request).select("customer service");
    if (request) {
      if (!this.customer) this.customer = request.customer;
      if (!this.service) this.service = request.service;
    }
  }
});

quotationSchema.set("toJSON", { virtuals: true, getters: true });

module.exports = mongoose.model("Quotation", quotationSchema);