require("dotenv").config();
const mongoose = require("mongoose");
const Quotation = require("../models/Quotation");
const Booking = require("../models/Booking");
const Invoice = require("../models/Invoice");

const APPLY = process.argv.includes("--apply");

const TARGETS = [
  { label: "quotations", model: Quotation, allowed: ["Draft", "Sent", "Accepted", "Rejected", "Expired"] },
  { label: "bookings", model: Booking, allowed: ["Pending", "Confirmed", "Assigned", "In Progress", "Completed", "Cancelled"] },
  { label: "invoices", model: Invoice, allowed: ["Unpaid", "Partially Paid", "Paid"] },
];

const keyOf = (v) => String(v ?? "").toLowerCase().replace(/[\s_-]+/g, "");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(APPLY ? "APPLY MODE\n" : "DRY RUN (add --apply to write)\n");

  for (const { label, model, allowed } of TARGETS) {
    const col = model.collection;
    const values = await col.distinct("status");

    for (const value of values) {
      const count = await col.countDocuments({ status: value });
      const target = allowed.find((a) => keyOf(a) === keyOf(value));

      if (!target) {
        console.log(`${label}: "${value}" (${count}) is not a known status, left unchanged`);
      } else if (target === value) {
        console.log(`${label}: "${value}" (${count}) already correct`);
      } else {
        console.log(`${label}: "${value}" -> "${target}" (${count})`);
        if (APPLY) await col.updateMany({ status: value }, { $set: { status: target } });
      }
    }
  }
  process.exit(0);
})();