const Invoice = require("../../../models/Invoice");
const Booking = require("../../../models/Booking");
const Payment = require("../../../models/Payment");

const {
  buildEmployeeProfileMap,
  formatEmployeeProfileSummary,
} = require("./employeeHelper");
const {
  compactStatusKey,
  isCompletedStatus,
  resolveQuotationAmount,
} = require("./domainHelpers");

const normalizeInvoiceStatus = (status, legacyPaymentStatus) => {
  const candidate = compactStatusKey(status || legacyPaymentStatus || "");

  if (candidate === "paid") return "Paid";
  if (candidate === "partiallypaid") return "Partially Paid";
  return "Unpaid";
};

const populateInvoice = (query) =>
  query.populate({
    path: "booking",
    strictPopulate: false,
    populate: [
      { path: "customer", select: "firstName lastName email phone", strictPopulate: false },
      { path: "service", select: "name category price basePrice", strictPopulate: false },
      { path: "quotation", strictPopulate: false },
      { path: "employee", select: "firstName lastName email phone skills isActive createdAt", strictPopulate: false },
    ],
  });

const formatInvoiceResponse = (invoiceDoc, payments = [], employeeContext = null) => {
  if (!invoiceDoc) return null;
  const raw = invoiceDoc.toObject ? invoiceDoc.toObject() : { ...invoiceDoc };

  const rawEmployee = raw.employee || raw.booking?.employee || null;
  const resolvedEmployee = formatEmployeeProfileSummary(
    rawEmployee,
    employeeContext
  );
  const resolvedBooking = raw.booking
    ? {
      ...raw.booking,
      employee: resolvedEmployee || raw.booking.employee || null,
    }
    : null;

  const resolvedCustomer = raw.customer || raw.booking?.customer || null;
  const resolvedService = raw.service || raw.booking?.service || null;
  const resolvedQuotation = raw.quotation || raw.booking?.quotation || null;

  const roundCurrency = (value) =>
    Math.round((Number(value) || 0) * 100) / 100;

  const total = roundCurrency(
    raw.total !== undefined ? raw.total : raw.totalAmount
  );
  const discount = roundCurrency(raw.discount);
  const tax = roundCurrency(
    raw.tax !== undefined ? raw.tax : raw.taxAmount
  );
  const subtotal = roundCurrency(
    raw.subtotal !== undefined ? raw.subtotal : total
  );

  const sortedPayments = [...payments]
    .sort((a, b) => new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt))
    .map((p) => ({
      _id: p._id,
      paymentNo: p.paymentNo || "",
      invoice: p.invoice,
      date: p.date || p.createdAt || null,
      amount: roundCurrency(p.amount),
      method: p.method || "",
      referenceNo: p.referenceNo || "",
      createdAt: p.createdAt || null,
    }));

  let status = normalizeInvoiceStatus(raw.status, raw.paymentStatus);

  const paymentsSum = roundCurrency(
    sortedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0)
  );

  let amountPaid = 0;
  if (sortedPayments.length > 0) {
    amountPaid = paymentsSum;
  } else if (status === "Paid") {
    amountPaid = total;
  } else {
    amountPaid = roundCurrency(raw.amountPaid);
  }

  const balance = Math.max(0, roundCurrency(total - amountPaid));

  if (sortedPayments.length > 0) {
    if (balance === 0 && total > 0) {
      status = "Paid";
    } else if (amountPaid > 0 && balance > 0 && status === "Unpaid") {
      status = "Partially Paid";
    }
  }

  const normalizedItems = (Array.isArray(raw.items) ? raw.items : []).map(
    (item) => {
      const qty = Number(item.qty || 1);
      const unitPrice =
        item.unitPrice !== undefined
          ? Number(item.unitPrice)
          : qty > 0
            ? Number(item.amount || 0) / qty
            : Number(item.amount || 0);

      return {
        description:
          item.description || resolvedService?.name || "Service Charge",
        qty,
        unitPrice,
      };
    }
  );

  return {
    _id: raw._id,
    invoiceNo: raw.invoiceNo || raw.invoiceNumber || "",
    booking: resolvedBooking,
    customer: resolvedCustomer,
    service: resolvedService,
    employee: resolvedEmployee,
    quotation: resolvedQuotation,
    items: normalizedItems,
    subtotal,
    discount,
    tax,
    total,
    amountPaid,
    balance,
    status,
    dueDate: raw.dueDate || null,
    payments: sortedPayments,
    paymentMethod:
      raw.paymentMethod ||
      (sortedPayments.length > 0
        ? sortedPayments[sortedPayments.length - 1]?.method || ""
        : ""),
    paidAt:
      raw.paidAt ||
      (status === "Paid" && sortedPayments.length > 0
        ? sortedPayments[sortedPayments.length - 1]?.date ||
        sortedPayments[sortedPayments.length - 1]?.createdAt ||
        null
        : null),
    createdAt: raw.createdAt || raw.issueDate || null,
    updatedAt: raw.updatedAt || null,
  };
};

const formatInvoicesWithPayments = async (invoiceDocs = []) => {
  if (!Array.isArray(invoiceDocs) || invoiceDocs.length === 0) return [];

  const invoiceIds = invoiceDocs.map((inv) => inv._id);
  const rawEmployees = invoiceDocs
    .map((inv) => inv.employee || inv.booking?.employee)
    .filter(Boolean);

  const [allPayments, employeeContext] = await Promise.all([
    Payment.find({
      invoice: { $in: invoiceIds },
    })
      .sort({ date: 1, createdAt: 1 })
      .lean(),
    buildEmployeeProfileMap(rawEmployees),
  ]);

  const paymentsByInvoice = new Map();
  for (const payment of allPayments) {
    const key = String(payment.invoice);
    if (!paymentsByInvoice.has(key)) {
      paymentsByInvoice.set(key, []);
    }
    paymentsByInvoice.get(key).push(payment);
  }

  return invoiceDocs.map((inv) =>
    formatInvoiceResponse(
      inv,
      paymentsByInvoice.get(String(inv._id)) || [],
      employeeContext
    )
  );
};

const formatInvoiceWithPayments = async (invoiceDoc) => {
  if (!invoiceDoc) return null;
  const rawEmployee = invoiceDoc.employee || invoiceDoc.booking?.employee;

  const [payments, employeeContext] = await Promise.all([
    Payment.find({ invoice: invoiceDoc._id })
      .sort({ date: 1, createdAt: 1 })
      .lean(),
    buildEmployeeProfileMap(rawEmployee ? [rawEmployee] : []),
  ]);

  return formatInvoiceResponse(invoiceDoc, payments, employeeContext);
};



module.exports = {
  populateInvoice,
  isCompletedStatus,
  formatInvoicesWithPayments,
  formatInvoiceWithPayments,
};