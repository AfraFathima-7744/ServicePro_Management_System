require("dotenv").config();
const mongoose = require("mongoose");

const APPLY = process.argv.includes("--apply");
const DELETE_PREMATURE = process.argv.includes("--delete-premature");

const STATUS = { unpaid: "Unpaid", partially_paid: "Partially Paid", paid: "Paid" };
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(APPLY ? "APPLY MODE\n" : "DRY RUN (add --apply to write)\n");

  const db = mongoose.connection;
  const legacy = await db
    .collection("invoices")
    .find({ invoiceNumber: { $exists: true }, invoiceNo: { $exists: false } })
    .toArray();

  console.log(`${legacy.length} invoice(s) in Dev A's old format\n`);

  for (const inv of legacy) {
    const booking = inv.booking
      ? await db.collection("bookings").findOne({ _id: inv.booking }, { projection: { status: 1, bookingId: 1 } })
      : null;
    const done = booking && /^completed$/i.test(String(booking.status));
    const label = `${inv.invoiceNumber} (${booking?.bookingId || "no booking"})`;
    const paid = Number(inv.amountPaid) || 0;

    // created when the booking was made, before the work was done, and nothing paid
    if (DELETE_PREMATURE && !done && paid === 0) {
      console.log(`${label}: made before the service was completed, nothing paid -> delete`);
      if (APPLY) await db.collection("invoices").deleteOne({ _id: inv._id });
      continue;
    }

    let items = (inv.items || []).map((i) => ({
      description: i.description || "Service charge",
      qty: i.qty ?? 1,
      unitPrice: i.unitPrice ?? i.amount ?? 0,
    }));
    if (items.length === 0) {
      const service = inv.service ? await db.collection("services").findOne({ _id: inv.service }) : null;
      items = [{ description: service?.name || "Service charge", qty: 1, unitPrice: Number(inv.totalAmount) || 0 }];
    }

    const total = Number(inv.total ?? inv.totalAmount) || 0;
    const set = {
      invoiceNo: inv.invoiceNumber,
      items,
      subtotal: Number(inv.subtotal) || items.reduce((s, i) => s + i.qty * i.unitPrice, 0),
      discount: Number(inv.discount) || 0,
      tax: Number(inv.tax ?? inv.taxAmount) || 0,
      total,
      dueDate: inv.dueDate || addDays(inv.issueDate || inv.createdAt || new Date(), 14),
      status: STATUS[inv.paymentStatus] || inv.status || "Unpaid",
    };

    console.log(`${label}: converted, total ${total}, status ${set.status}${done ? "" : " (service not completed yet)"}`);

    if (paid > 0) {
      const count = await db.collection("payments").countDocuments({ invoice: inv._id });
      if (count === 0) {
        console.log(`  CHECK BY HAND: it shows ${paid} paid but has no payment record. Record the payment in the Invoices screen.`);
      }
    }
    if (APPLY) await db.collection("invoices").updateOne({ _id: inv._id }, { $set: set });
  }

  if (!DELETE_PREMATURE) {
    console.log("\nTo remove invoices made before completion (and unpaid), run again with --delete-premature");
  }
  process.exit(0);
})();