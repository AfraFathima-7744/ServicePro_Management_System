const Quotation = require("../models/Quotation");

const expireOldQuotes = async () => {
  const result = await Quotation.updateMany(
    { status: "Sent", validUntil: { $lt: new Date() } },
    { $set: { status: "Expired" } }
  );
  if (result.modifiedCount > 0) {
    console.log(`✔ Expired ${result.modifiedCount} quotation(s)`);
  }
};

module.exports = expireOldQuotes;