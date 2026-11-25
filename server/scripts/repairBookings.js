require("dotenv").config();
const mongoose = require("mongoose");
const Booking = require("../models/Booking");

const APPLY = process.argv.includes("--apply");
const norm = (v) => String(v ?? "").toLowerCase().replace(/[\s_-]+/g, "");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(APPLY ? "APPLY MODE\n" : "DRY RUN (add --apply to write)\n");

  const col = Booking.collection;
  const docs = await col
    .find({ $or: [{ scheduledStart: { $exists: false } }, { scheduledStart: null }] })
    .toArray();

  for (const doc of docs) {
    const status = norm(doc.status);
    const label = doc.bookingId || String(doc._id);

    if (status === "confirmed" && !doc.employee) {
      console.log(`${label}: confirmed but never scheduled -> Pending (needs scheduling)`);
      if (APPLY) await col.updateOne({ _id: doc._id }, { $set: { status: "Pending" } });
    } else if (["assigned", "inprogress", "completed"].includes(status)) {
      console.log(`${label}: ${doc.status} but has no schedule. Open it in Bookings and use Reschedule.`);
    } else {
      console.log(`${label}: ${doc.status} (no schedule yet, left unchanged)`);
    }
  }

  console.log(`\n${docs.length} booking(s) without a schedule checked.`);
  process.exit(0);
})();