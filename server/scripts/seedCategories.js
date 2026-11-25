require("dotenv").config();
const mongoose = require("mongoose");
const Category = require("../models/Category");

const NAMES = [
  "Cleaning",
  "Air Conditioning",
  "Appliances",
  "Plumbing",
  "Electrical & Security",
  "Painting & Carpentry",
  "Pest Control & Gardening",
  "Handyman",
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  for (const name of NAMES) {
    const exists = await Category.findOne({ name }).collation({ locale: "en", strength: 2 });
    if (exists) {
      console.log(`Already exists: ${name}`);
      continue;
    }
    await Category.create({ name });
    console.log(`Created: ${name}`);
  }

  process.exit(0);
})();