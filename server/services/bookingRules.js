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

const skillKey = (s) =>
  String(s ?? "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

// "cleaning" and "sofa cleaning" share a whole word, so they belong to the same area
const hasWords = (text, part) => Boolean(part) && ` ${text} `.includes(` ${part} `);
const sameArea = (a, b) => Boolean(a) && Boolean(b) && (a === b || hasWords(a, b) || hasWords(b, a));

// Everything that describes a service: its category, its own name, and any extra skills
const serviceSkillKeys = (service) => [
  ...new Set(
    [service?.category?.name, service?.name, ...(service?.requiredSkills || [])]
      .map(skillKey)
      .filter(Boolean)
  ),
];

// An employee can take a service when ANY of their skills matches ANY of those words
const canDoService = (service, employee) => {
  const needed = serviceSkillKeys(service);
  if (needed.length === 0) return true;
  const have = (employee?.skills || []).map(skillKey).filter(Boolean);
  return have.some((h) => needed.some((n) => sameArea(h, n)));
};

// What the screens show
const requiredSkillsFor = (service) =>
  [service?.category?.name, ...(service?.requiredSkills || [])].filter(Boolean);

// Same name as before, so the assign controllers and the assign window keep working
const missingSkills = (service, employee) =>
  canDoService(service, employee)
    ? []
    : [service?.category?.name || service?.name || "a matching skill"];

module.exports = { findConflict, getServiceForBooking, missingSkills, requiredSkillsFor, skillKey, canDoService };