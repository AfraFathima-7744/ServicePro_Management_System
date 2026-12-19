const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const User = require("../models/User");
const Quotation = require("../models/Quotation");
const ServiceRequest = require("../models/ServiceRequest");
const Notification = require("../models/Notification");
const { getServiceForBooking } = require("./bookingRules");

const fullName = (u) => (u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : "");

const customerNameFor = async (booking) => {
  let customerId = booking.customer;

  if (!customerId && booking.quotation) {
    const q = await Quotation.findById(booking.quotation).select("request customer").lean();
    customerId = q?.customer;
    if (!customerId && q?.request) {
      const r = await ServiceRequest.findById(q.request).select("customer").lean();
      customerId = r?.customer;
    }
  }
  if (!customerId) return "";

  const user = await User.findById(customerId).select("firstName lastName").lean();
  return fullName(user);
};

// Declines that still need the admin to pick another employee
const getUnresolvedDeclines = async () => {
  const since = new Date(Date.now() - 60 * 24 * 3600 * 1000);
  const responses = await mongoose.connection
    .collection("assignmentresponses")
    .find({ response: "Declined", respondedAt: { $gte: since } })
    .sort({ respondedAt: -1 })
    .limit(100)
    .toArray();
  if (!responses.length) return [];

  const bookings = await Booking.find({ _id: { $in: responses.map((r) => r.booking) } });
  const byId = new Map(bookings.map((b) => [String(b._id), b]));

  const open = responses.filter((r) => {
    const b = byId.get(String(r.booking));
    return b && b.status === "Assigned" && b.employee && String(b.employee) === String(r.employee);
  });
  if (!open.length) return [];

  const employees = await User.find({ _id: { $in: open.map((r) => r.employee) } })
    .select("firstName lastName")
    .lean();
  const nameOf = new Map(employees.map((u) => [String(u._id), fullName(u)]));

  return Promise.all(
    open.map(async (r) => {
      const b = byId.get(String(r.booking));
      const [service, customerName] = await Promise.all([getServiceForBooking(b), customerNameFor(b)]);
      return {
        responseId: String(r._id),
        bookingObjectId: String(b._id),
        bookingId: b.bookingId,
        employeeId: String(r.employee),
        employeeName: nameOf.get(String(r.employee)) || "An employee",
        reason: r.declineReason || "",
        respondedAt: r.respondedAt,
        serviceName: service?.name || "Service",
        customerName,
        scheduledStart: b.scheduledStart || null,
      };
    })
  );
};

// One bell notification per decline, created the first time the admin app sees it
const syncDeclineNotifications = async () => {
  try {
    const declines = await getUnresolvedDeclines();
    if (!declines.length) return;

    const known = new Set(
      await Notification.distinct("refId", {
        type: "assignment_declined",
        refId: { $in: declines.map((d) => d.responseId) },
      })
    );

    for (const d of declines) {
      if (known.has(d.responseId)) continue;

      const message = `${d.employeeName} declined ${d.bookingId} (${d.serviceName}${
        d.customerName ? ` for ${d.customerName}` : ""
      }).${d.reason ? ` Reason: ${d.reason}` : ""}`.slice(0, 290);

      try {
        await Notification.create({
          type: "assignment_declined",
          title: "Job declined by an employee",
          message,
          link: `/admin/bookings?booking=${d.bookingObjectId}&reassign=1`,
          refId: d.responseId,
          meta: {
            bookingObjectId: d.bookingObjectId,
            bookingId: d.bookingId,
            employeeId: d.employeeId,
            employeeName: d.employeeName,
            serviceName: d.serviceName,
            customerName: d.customerName,
            reason: d.reason,
            scheduledStart: d.scheduledStart,
          },
          createdAt: d.respondedAt,
        });
      } catch (err) {
        if (err.code !== 11000) throw err; // another admin's request created it first
      }
    }
  } catch (error) {
    console.error("Decline notification sync failed:", error.message);
  }
};

module.exports = { getUnresolvedDeclines, syncDeclineNotifications };