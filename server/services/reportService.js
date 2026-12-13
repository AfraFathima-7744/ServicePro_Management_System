const User = require("../models/User");
const Service = require("../models/Service");
const ServiceRequest = require("../models/ServiceRequest");
const Quotation = require("../models/Quotation");
const Booking = require("../models/Booking");
const Invoice = require("../models/Invoice");
const Payment = require("../models/Payment");
const { syncAcceptedQuotations } = require("./bookingService");
const { getUnresolvedDeclines } = require("./declineService");
const { syncInvoicesForCompletedBookings } = require("./invoiceService");
const Review = require("../models/Review");

// Month buckets use this timezone. Override with REPORT_TIMEZONE in .env if needed.
const TZ = process.env.REPORT_TIMEZONE || "Asia/Colombo";
const DAY = 24 * 60 * 60 * 1000;

const round2 = (n) => Math.round((n || 0) * 100) / 100;
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);

const keyFor = (date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}`;
};

// ["2026-06", ..., "2026-11"] oldest first
const monthKeys = (count) => {
  const [y, m] = keyFor(new Date()).split("-").map(Number);
  return Array.from({ length: count }, (_, idx) =>
    keyFor(new Date(Date.UTC(y, m - 1 - (count - 1 - idx), 15, 12)))
  );
};

const windowStart = (keys) => {
  const [y, m] = keys[0].split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1) - 2 * DAY);
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const monthlyTotals = async (Model, dateField, sumField, keys, match = {}) => {
  const rows = await Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: windowStart(keys) } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: `$${dateField}`, timezone: TZ } },
        count: { $sum: 1 },
        amount: { $sum: sumField ? `$${sumField}` : 0 },
      },
    },
  ]);
  const map = Object.fromEntries(rows.map((r) => [r._id, r]));
  return keys.map((k) => ({
    month: k,
    count: map[k]?.count || 0,
    amount: round2(map[k]?.amount || 0),
  }));
};

const QUOTE_STATUSES = ["Draft", "Sent", "Accepted", "Rejected", "Expired"];
const BOOKING_STATUSES = ["Pending", "Confirmed", "Assigned", "In Progress", "Completed", "Cancelled"];
const norm = (v) => String(v ?? "").toLowerCase().replace(/[\s_-]+/g, "");

const statusCounts = async (Model, match = {}, canonical = []) => {
  const rows = await Model.aggregate([
    { $match: match },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const out = {};
  for (const r of rows) {
    const key = norm(r._id);
    const name =
      (key === "pending" && canonical.includes("Sent") && "Sent") ||
      canonical.find((c) => norm(c) === key) ||
      r._id;
    out[name] = (out[name] || 0) + r.count;
  }
  return out;
};

// ---------------- Customers ----------------
const customerStats = async () => {
  const [total, new30d, perCustomer] = await Promise.all([
    User.countDocuments({ role: "customer" }),
    User.countDocuments({
      role: "customer",
      createdAt: { $gte: new Date(Date.now() - 30 * DAY) },
    }),
    ServiceRequest.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $group: { _id: "$customer", requests: { $sum: 1 } } },
      { $sort: { requests: -1 } },
    ]),
  ]);

  // "Repeat" = a customer with two or more non-cancelled requests
  const repeat = perCustomer.filter((r) => r.requests >= 2).length;
  const top = perCustomer.slice(0, 5);
  const users = await User.find({ _id: { $in: top.map((r) => r._id) } }).select(
    "firstName lastName email"
  );
  const userMap = Object.fromEntries(users.map((u) => [String(u._id), u]));

  return {
    total,
    new30d,
    withRequests: perCustomer.length,
    repeat,
    repeatRate: pct(repeat, perCustomer.length),
    topCustomers: top.map((r) => {
      const u = userMap[String(r._id)];
      return {
        name: u ? `${u.firstName} ${u.lastName}` : "Deleted user",
        email: u?.email || "",
        requests: r.requests,
      };
    }),
  };
};

// ---------------- Services ----------------
const requestStages = (quotationField) => [
  {
    $lookup: {
      from: Quotation.collection.name,
      localField: quotationField,
      foreignField: "_id",
      as: "q",
    },
  },
  { $unwind: "$q" },
  {
    $lookup: {
      from: ServiceRequest.collection.name,
      localField: "q.request",
      foreignField: "_id",
      as: "r",
    },
  },
  { $unwind: "$r" },
];

const serviceStats = async () => {
  const [requestRows, doneRows, invoicedRows, services] = await Promise.all([
    ServiceRequest.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $group: { _id: "$service", requests: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { status: "Completed" } },
      ...requestStages("quotation"),
      { $group: { _id: "$r.service", completed: { $sum: 1 } } },
    ]),
    Invoice.aggregate([
      {
        $lookup: {
          from: Booking.collection.name,
          localField: "booking",
          foreignField: "_id",
          as: "b",
        },
      },
      { $unwind: "$b" },
      ...requestStages("b.quotation"),
      { $group: { _id: "$r.service", invoiced: { $sum: "$total" } } },
    ]),
    Service.find().select("name status"),
  ]);

  const reqMap = Object.fromEntries(requestRows.map((r) => [String(r._id), r.requests]));
  const doneMap = Object.fromEntries(doneRows.map((r) => [String(r._id), r.completed]));
  const invMap = Object.fromEntries(invoicedRows.map((r) => [String(r._id), r.invoiced]));

  const rows = services
    .map((s) => {
      const id = String(s._id);
      const requests = reqMap[id] || 0;
      const completed = doneMap[id] || 0;
      return {
        serviceId: s._id,
        name: s.name,
        status: s.status,
        requests,
        completed,
        completionRate: pct(completed, requests),
        invoiced: round2(invMap[id] || 0),
      };
    })
    .sort((a, b) => b.requests - a.requests || b.invoiced - a.invoiced);

  return {
    rows,
    totals: {
      requests: rows.reduce((s, r) => s + r.requests, 0),
      completed: rows.reduce((s, r) => s + r.completed, 0),
      invoiced: round2(rows.reduce((s, r) => s + r.invoiced, 0)),
    },
  };
};

// ---------------- Staff ----------------
const staffStats = async () => {
  const [employees, rows, ratingRows] = await Promise.all([
    User.find({ role: "employee" }).select("firstName lastName email skills isActive"),
    Booking.aggregate([
      {
        $match: {
          employee: { $ne: null },
          $expr: { $ne: [{ $toLower: "$status" }, "cancelled"] },
        },
      },
      {
        $group: {
          _id: "$employee",
          assigned: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: [{ $toLower: "$status" }, "completed"] }, 1, 0] } },
          hours: {
            $sum: { $divide: [{ $subtract: ["$scheduledEnd", "$scheduledStart"] }, 3600000] },
          },
        },
      },
    ]),
    Review.aggregate([
      { $match: { status: /^approved$/i, employee: { $ne: null } } },
      { $group: { _id: "$employee", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
  ]);

  const map = Object.fromEntries(rows.map((r) => [String(r._id), r]));
  const ratings = Object.fromEntries(ratingRows.map((r) => [String(r._id), r]));

  return employees
    .map((e) => {
      const r = map[String(e._id)] || {};
      const rate = ratings[String(e._id)];
      return {
        employeeId: e._id,
        name: `${e.firstName} ${e.lastName}`,
        email: e.email,
        skills: e.skills || [],
        isActive: e.isActive,
        assigned: r.assigned || 0,
        completed: r.completed || 0,
        hoursScheduled: round2(r.hours || 0),
        attendanceHours: null, // filled in once the attendance model is merged
        averageRating: rate ? Math.round(rate.avg * 10) / 10 : null,
        reviewCount: rate ? rate.count : 0,
      };
    })
    .sort((a, b) => b.completed - a.completed || b.assigned - a.assigned);
};

// ---------------- Finance ----------------
const invoiceRows = () =>
  Invoice.aggregate([
    {
      $lookup: {
        from: Payment.collection.name,
        localField: "_id",
        foreignField: "invoice",
        as: "p",
      },
    },
    {
      $project: {
        invoiceNo: 1,
        total: 1,
        status: 1,
        dueDate: 1,
        paid: { $sum: "$p.amount" },
      },
    },
  ]);

const financeStats = async (keys) => {
  const [rows, invoicedMonthly, collectedMonthly, methodRows, recent] = await Promise.all([
    invoiceRows(),
    monthlyTotals(Invoice, "createdAt", "total", keys),
    monthlyTotals(Payment, "date", "amount", keys),
    Payment.aggregate([
      { $group: { _id: "$method", amount: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Payment.find().sort({ date: -1, createdAt: -1 }).limit(5).populate("invoice", "invoiceNo"),
  ]);

  const today = startOfToday();
  let invoiced = 0;
  let collected = 0;
  let overdueCount = 0;
  let overdueAmount = 0;
  const byStatus = {};

  rows.forEach((r) => {
    invoiced += r.total;
    collected += r.paid;
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    if (r.status !== "Paid" && new Date(r.dueDate) < today) {
      overdueCount += 1;
      overdueAmount += r.total - r.paid;
    }
  });

  return {
    summary: {
      invoiced: round2(invoiced),
      collected: round2(collected),
      outstanding: round2(invoiced - collected),
      overdueCount,
      overdueAmount: round2(overdueAmount),
      collectionRate: pct(collected, invoiced),
    },
    monthly: keys.map((k, i) => ({
      month: k,
      invoiced: invoicedMonthly[i].amount,
      collected: collectedMonthly[i].amount,
    })),
    byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    byMethod: methodRows.map((m) => ({
      method: m._id,
      amount: round2(m.amount),
      count: m.count,
    })),
    recentPayments: recent.map((p) => ({
      paymentNo: p.paymentNo,
      invoiceNo: p.invoice?.invoiceNo || "",
      amount: p.amount,
      method: p.method,
      date: p.date,
    })),
  };
};

// ---------------- Public report functions ----------------
const getCustomerReport = async () => {
  const keys = monthKeys(6);
  const [stats, signups] = await Promise.all([
    customerStats(),
    monthlyTotals(User, "createdAt", null, keys, { role: "customer" }),
  ]);
  return {
    summary: {
      total: stats.total,
      new30d: stats.new30d,
      withRequests: stats.withRequests,
      repeat: stats.repeat,
      repeatRate: stats.repeatRate,
    },
    signupsByMonth: signups.map((m) => ({ month: m.month, customers: m.count })),
    topCustomers: stats.topCustomers,
  };
};

const getServiceReport = () => serviceStats();

const getStaffReport = async () => ({
  rows: await staffStats(),
  notes: ["Attendance hours and ratings appear once those modules are merged."],
});

const getFinanceReport = () => financeStats(monthKeys(12));

const getDashboard = async () => {
    await syncAcceptedQuotations();
    await syncInvoicesForCompletedBookings();
  const keys = monthKeys(6);
  const [customers, services, finance, requestStatus, quoteStatus, bookingStatus, requestsMonthly] =
    await Promise.all([
      customerStats(),
      serviceStats(),
      financeStats(keys),
      statusCounts(ServiceRequest),
      statusCounts(Quotation, {}, QUOTE_STATUSES),
      statusCounts(Booking, {}, BOOKING_STATUSES),
      monthlyTotals(ServiceRequest, "createdAt", null, keys),
    ]);
      const pendingReviews = await Review.countDocuments({ status: /^pending$/i });
  const declined = await getUnresolvedDeclines();

  const active =
    (bookingStatus.Confirmed || 0) + (bookingStatus.Assigned || 0) + (bookingStatus["In Progress"] || 0);

  return {
    kpis: {
      totalCustomers: customers.total,
      newCustomers: customers.new30d,
      repeatCustomers: customers.repeat,
      repeatRate: customers.repeatRate,
      awaitingReview: requestStatus.submitted || 0,
      openRequests: (requestStatus.submitted || 0) + (requestStatus.under_review || 0),
      draftQuotations: quoteStatus.Draft || 0,
      sentQuotations: quoteStatus.Sent || 0,
      needsScheduling: bookingStatus.Pending || 0,
      awaitingAssignment: bookingStatus.Confirmed || 0,
      activeBookings: active,
      completedBookings: bookingStatus.Completed || 0,
      declinedJobs: declined.length,
      ...finance.summary,
      pendingReviews,
    },
    requestsByMonth: requestsMonthly.map((m) => ({ month: m.month, requests: m.count })),
    revenueByMonth: finance.monthly,
    topServices: services.rows.filter((r) => r.requests > 0).slice(0, 5),
    bookingStatus: Object.entries(bookingStatus).map(([status, count]) => ({ status, count })),
  };
};

module.exports = {
  getDashboard,
  getCustomerReport,
  getServiceReport,
  getStaffReport,
  getFinanceReport,
};