require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Service = require("../models/Service");
const ServiceRequest = require("../models/ServiceRequest");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  /// const customer = await User.findOne({ role: "customer" });

    const email = process.argv[2];
  const customer = await User.findOne(
    email ? { email: email.toLowerCase(), role: "customer" } : { role: "customer" }
  );
  const service = await Service.findOne({
    status: "Active",
    basePrice: { $exists: true },
  });

  if (!customer || !service) {
    console.log("You need at least one customer account and one valid active service first.");
    process.exit(1);
  }

  const doc = await ServiceRequest.create({
    customer: customer._id,
    service: service._id,
    preferredDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    preferredTime: "10:00 AM",
    address: "12 Lake Road, Colombo",
    description: "Test request created for admin review testing.",
    images: [],
  });

  console.log("Created test request:", doc._id.toString());
  process.exit(0);
})();