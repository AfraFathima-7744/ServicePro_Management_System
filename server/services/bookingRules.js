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
  const withCategory = (query) => query.populate("category", "name");

  if (booking.service) {
    const direct = await withCategory(Service.findById(booking.service));
    if (direct) return direct;
  }
  const quotation = await Quotation.findById(booking.quotation);
  if (quotation?.service) {
    const viaQuote = await withCategory(Service.findById(quotation.service));
    if (viaQuote) return viaQuote;
  }
  const request = quotation && (await ServiceRequest.findById(quotation.request));
  return (request && (await withCategory(Service.findById(request.service)))) || null;
};

// "Electrical & Security" and "electrical and security" are the same skill
const skillKey = (s) =>
  String(s ?? "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

// A service needs its extra skills if it lists any, otherwise the skill of its category
const requiredSkillsFor = (service) => {
  const extra = (service?.requiredSkills || []).filter(Boolean);
  if (extra.length) return extra;
  const category = service?.category?.name;
  return category ? [category] : [];
};

const missingSkills = (service, employee) => {
  const have = new Set((employee?.skills || []).map(skillKey));
  return requiredSkillsFor(service).filter((s) => !have.has(skillKey(s)));
};

module.exports = { findConflict, getServiceForBooking, missingSkills, requiredSkillsFor, skillKey };