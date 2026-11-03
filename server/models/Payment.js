const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    paymentNo: { type: String, required: true, unique: true },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: "Invoice", required: true },
    date: { type: Date, default: Date.now },
    amount: { type: Number, required: true, min: 0.01 },
    method: {
      type: String,
      enum: ["Cash", "Bank Transfer", "Card Reference"],
      required: true,
    },
    referenceNo: { type: String, default: "" },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);