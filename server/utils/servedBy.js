const EmployeeProfile = require("../models/EmployeeProfile");

// Who did the work, for the invoice. `employee` is a populated user, or null.
const servedByFor = async (employee, { includePhone = false } = {}) => {
  if (!employee || !employee._id) return null;

  const profile = await EmployeeProfile.findOne({ user: employee._id }).select("employeeId").lean();

  return {
    name: `${employee.firstName || ""} ${employee.lastName || ""}`.trim(),
    employeeId: profile?.employeeId || "",
    phone: includePhone ? employee.phone || "" : "",
  };
};

module.exports = servedByFor;