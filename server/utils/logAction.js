const AuditLog = require("../models/AuditLog");

const logAction = async ({ user, module, recordId, action, oldValue = "", newValue = "" }) => {
  try {
    await AuditLog.create({ user, module, recordId, action, oldValue, newValue });
  } catch (error) {
    console.error("Audit log failed:", error.message);
  }
};

module.exports = logAction;