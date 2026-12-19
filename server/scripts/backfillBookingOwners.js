require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Booking = require("../models/Booking");
const Quotation = require("../models/Quotation");
const ServiceRequest = require("../models/ServiceRequest");

(async () => {
  await connectDB();
  const apply = process.argv.includes("--apply");
  const bookings = await Booking.find({ $or: [{ customer: null }, { service: null }] });

  for (const b of bookings) {
    const quote = b.quotation && (await Quotation.findById(b.quotation));
    const request = quote && (await ServiceRequest.findById(quote.request));
    const set = {};
    const customer = b.customer || quote?.customer || request?.customer;
    const service = b.service || quote?.service || request?.service;
    if (customer) set.customer = customer;
    if (service) set.service = service;
    for (const key of ["address", "preferredDate", "preferredTime"]) {
      if (!b[key] && request?.[key]) set[key] = request[key];
    }
    console.log(b.bookingId, Object.keys(set).join(", ") || "nothing to fill");
    if (apply && Object.keys(set).length) await Booking.updateOne({ _id: b._id }, { $set: set });
  }

  console.log(apply ? "Saved." : "Preview only. Nothing changed.");
  await mongoose.disconnect();
})();