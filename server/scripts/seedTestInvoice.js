require("dotenv").config();
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Invoice = require("../models/Invoice");
const { createInvoiceFromBooking } = require("../services/invoiceService");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const invoiced = await Invoice.distinct("booking");
  const booking = await Booking.findOne({
    status: { $in: ["Assigned", "In Progress", "Completed"] },
    _id: { $nin: invoiced },
  }).sort({ createdAt: -1 });

  if (!booking) {
    console.log("No assigned booking without an invoice. Schedule and assign a booking first.");
    process.exit(1);
  }

  booking.status = "Completed";
  booking.tasks.forEach((t) => {
    t.status = "Completed";
  });
  await booking.save();

  const invoice = await createInvoiceFromBooking(booking._id);
  console.log(`Created invoice ${invoice.invoiceNo} (total ${invoice.total}) for ${booking.bookingId}`);
  process.exit(0);
})();