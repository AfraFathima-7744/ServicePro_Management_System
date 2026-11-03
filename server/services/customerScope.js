const ServiceRequest = require("../models/ServiceRequest");
const Quotation = require("../models/Quotation");
const Booking = require("../models/Booking");

const getCustomerBookingIds = async (customerId) => {
  const requestIds = await ServiceRequest.distinct("_id", { customer: customerId });
  const quotationIds = await Quotation.distinct("_id", { request: { $in: requestIds } });
  return Booking.distinct("_id", { quotation: { $in: quotationIds } });
};

const getBookingCustomerId = async (booking) => {
  const quotation = await Quotation.findById(booking.quotation).select("request");
  const request = quotation && (await ServiceRequest.findById(quotation.request).select("customer"));
  return request ? String(request.customer) : null;
};

module.exports = { getCustomerBookingIds, getBookingCustomerId };