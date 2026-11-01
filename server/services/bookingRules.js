const Booking = require("../models/Booking");
const Quotation = require("../models/Quotation");
const ServiceRequest = require("../models/ServiceRequest");
const Service = require("../models/Service");

const BUSY_STATUSES = ["Confirmed", "Assigned", "In Progress"];

const findConflict = (employeeId, bookingId, start, end) =>
  Booking.findOne({
    _id: { $ne: bookingId },
    employee: employeeId,
    status: { $in: BUSY_STATUSES },
    scheduledStart: { $lt: end },
    scheduledEnd: { $gt: start },
  });

const getServiceForBooking = async (booking) => {
  const quotation = await Quotation.findById(booking.quotation);
  const request = quotation && (await ServiceRequest.findById(quotation.request));
  const service = request && (await Service.findById(request.service));
  return service || null;
};

const missingSkills = (service, employee) => {
  const have = new Set((employee.skills || []).map((s) => String(s).toLowerCase()));
  return (service?.requiredSkills || []).filter((s) => !have.has(String(s).toLowerCase()));
};

module.exports = { findConflict, getServiceForBooking, missingSkills };