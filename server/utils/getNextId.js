const Counter = require("../models/Counter");

const getNextId = async (name, prefix) => {
  const year = new Date().getFullYear();
  const counter = await Counter.findOneAndUpdate(
    { name, year },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return `${prefix}-${year}-${String(counter.seq).padStart(4, "0")}`;
};

module.exports = getNextId;