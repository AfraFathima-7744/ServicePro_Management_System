require("dotenv").config();
const mongoose = require("mongoose");
const Quotation = require("../models/Quotation");
const ServiceRequest = require("../models/ServiceRequest");
const Booking = require("../models/Booking");
const { createBookingFromQuote } = require("../services/bookingService");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const booked = await Booking.distinct("quotation");
  const quotation = await Quotation.findOne({
    status: { $in: ["Sent", "Accepted"] },
    _id: { $nin: booked },
  }).sort({ createdAt: -1 });

  if (!quotation) {
    console.log("No Sent quotation without a booking. Create and send a quotation first.");
    process.exit(1);
  }

  quotation.status = "Accepted";
  await quotation.save();
  await ServiceRequest.findByIdAndUpdate(quotation.request, { status: "accepted" });

  const booking = await createBookingFromQuote(quotation._id);
  console.log(`Created booking ${booking.bookingId} from ${quotation.quoteId}`);
  process.exit(0);
})();