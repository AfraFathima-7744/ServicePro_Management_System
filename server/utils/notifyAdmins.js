const Notification = require("../models/Notification");

const notifyAdmins = async ({ type = "general", title, message = "", link = "", refId = "" }) => {
  try {
    if (refId) {
      const existing = await Notification.findOne({ type, refId: String(refId) });
      if (existing) return existing;
    }
    return await Notification.create({ type, title, message, link, refId: String(refId) });
  } catch (error) {
    console.error("Notification failed:", error.message);
    return null; // a failed notification must never break the main action
  }
};

module.exports = notifyAdmins;