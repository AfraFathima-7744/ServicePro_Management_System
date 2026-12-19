require("dotenv").config();
const mongoose = require("mongoose");

const FIX = process.argv.includes("--fix");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection;

  const bookings = await db.collection("bookings").find({ status: /^completed$/i }).toArray();
  console.log(`${bookings.length} completed booking(s)\n`);

  for (const b of bookings) {
    const label = b.bookingId || String(b._id);
    const inv = await db.collection("invoices").findOne({ booking: b._id });
    const quote = b.quotation
      ? await db.collection("quotations").findOne({ _id: b.quotation }, { projection: { quoteId: 1 } })
      : null;

    let result;
    if (inv && inv.invoiceNo) result = `invoice ${inv.invoiceNo} (${inv.status})`;
    else if (inv) result = `invoice ${inv.invoiceNumber || inv._id} in the OLD format (the sync converts it)`;
    else if (!b.quotation) result = "NO INVOICE: this booking has no quotation, so there is no agreed price";
    else if (!quote) result = "NO INVOICE: its quotation could not be found";
    else result = "no invoice yet (the sync creates it)";

    console.log(`${label}: ${result}`);
  }

  const early = await db.collection("invoices").countDocuments({ invoiceNumber: { $exists: true } });
  console.log(`\n${early} invoice(s) in the customer portal's format`);

  if (FIX) {
    const { syncInvoicesForCompletedBookings } = require("../services/invoiceService");
    const created = await syncInvoicesForCompletedBookings();
    console.log(`\nSync finished, ${created} invoice(s) created.`);
  } else {
    console.log("\nRun again with --fix to repair and create what is missing.");
  }
  process.exit(0);
})();