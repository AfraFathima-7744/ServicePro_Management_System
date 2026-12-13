const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Quotation = require("../models/Quotation");
const Invoice = require("../models/Invoice");
const Counter = require("../models/Counter");
const getNextId = require("../utils/getNextId");
const { getServiceForBooking } = require("./bookingRules");

const DUE_DAYS = 14; // payment terms

// The customer portal used to create an invoice the moment a booking was made, in its own
// format. The PRD says the invoice is generated when the service is COMPLETED, so such early
// invoices are removed again when nothing was paid. The real one is created at completion.
const REMOVE_EARLY_INVOICES = true;

const LEGACY_STATUS = { unpaid: "Unpaid", partially_paid: "Partially Paid", paid: "Paid" };

const reported = new Set(); // each problem booking is logged once, not every 30 seconds

const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const col = (name) => mongoose.connection.collection(name);
const isCompleted = (status) => /^completed$/i.test(String(status ?? ""));

const numberPart = (value, prefix) => {
  const text = String(value || "");
  if (!text.startsWith(prefix)) return 0;
  const n = parseInt(text.slice(prefix.length), 10);
  return Number.isFinite(n) ? n : 0;
};

// Failed attempts used up invoice numbers. Put the counter back to the highest real one.
const alignInvoiceCounter = async () => {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  const pattern = new RegExp(`^${prefix}`);

  const docs = await Invoice.collection
    .find({ $or: [{ invoiceNo: pattern }, { invoiceNumber: pattern }] }, { projection: { invoiceNo: 1, invoiceNumber: 1 } })
    .toArray();

  let highest = 0;
  for (const d of docs) {
    highest = Math.max(highest, numberPart(d.invoiceNo, prefix), numberPart(d.invoiceNumber, prefix));
  }

  await Counter.updateOne({ name: "INV", year }, { $set: { seq: highest } }, { upsert: true });
};

// A free invoice number, also free against numbers that came from the customer portal
const nextInvoiceNo = async () => {
  for (let i = 0; i < 20; i += 1) {
    const no = await getNextId("INV", "INV");
    const taken = await Invoice.collection.findOne({ $or: [{ invoiceNo: no }, { invoiceNumber: no }] });
    if (!taken) return no;
  }
  throw new Error("Could not find a free invoice number");
};

/**
 * Creates exactly one Invoice from a Completed booking.
 * Totals are frozen now and do not change if the quotation changes later.
 */
const createInvoiceFromBooking = async (bookingId, session = null) => {
  const booking = await Booking.findById(bookingId).session(session);
  if (!booking) throw new Error("Booking not found");

  const existing = await Invoice.collection.findOne({ booking: booking._id });
  if (existing) throw new Error("An invoice already exists for this booking");

  const quotation = booking.quotation ? await Quotation.findById(booking.quotation).session(session) : null;
  if (!quotation) throw new Error("This booking has no quotation, so there is no agreed price");

  let items = (quotation.items || []).map((i) => ({
    description: i.description || "Service charge",
    qty: i.qty || 1,
    unitPrice: i.unitPrice || 0,
  }));
  let subtotal;
  let discount;
  let tax;
  let total;

  if (items.length > 0) {
    subtotal = quotation.subtotal;
    discount = quotation.discountAmount;
    tax = quotation.taxAmount;
    total = quotation.total;
  } else {
    // a quotation with only a flat amount becomes one line
    const amount = Number(quotation.amount) || 0;
    const service = await getServiceForBooking(booking);
    items = [{ description: service?.name || "Service charge", qty: 1, unitPrice: amount }];
    subtotal = amount;
    discount = 0;
    tax = 0;
    total = amount;
  }

  const invoiceNo = await nextInvoiceNo();

  const [invoice] = await Invoice.create(
    [
      {
        invoiceNo,
        invoiceNumber: invoiceNo, // the shared database has a unique index on this field
        booking: booking._id,
        items,
        subtotal,
        discount,
        tax,
        total,
        dueDate: addDays(new Date(), DUE_DAYS),
        status: "Unpaid",
      },
    ],
    { session }
  );

  return invoice;
};

// Early invoices from the customer portal: booking not completed, nothing paid
const removeEarlyInvoices = async () => {
  if (!REMOVE_EARLY_INVOICES) return;

  const early = await Invoice.collection.find({ paymentStatus: { $exists: true } }).toArray();
  for (const inv of early) {
    if ((Number(inv.amountPaid) || 0) > 0) continue;
    if (await col("payments").countDocuments({ invoice: inv._id })) continue;

    const booking = inv.booking
      ? await col("bookings").findOne({ _id: inv.booking }, { projection: { status: 1 } })
      : null;

    if (!booking || !isCompleted(booking.status)) {
      await Invoice.collection.deleteOne({ _id: inv._id });
    }
  }
};

// The customer portal's invoices, converted to the shared format
const normalizeLegacyInvoices = async () => {
  const legacy = await Invoice.collection
    .find({ invoiceNumber: { $exists: true }, invoiceNo: { $exists: false } })
    .toArray();

  for (const inv of legacy) {
    const total = Number(inv.total ?? inv.totalAmount) || 0;

    let items = (inv.items || []).map((i) => ({
      description: i.description || "Service charge",
      qty: i.qty ?? 1,
      unitPrice: i.unitPrice ?? i.amount ?? 0,
    }));
    if (items.length === 0) {
      const service = inv.service ? await col("services").findOne({ _id: inv.service }) : null;
      items = [{ description: service?.name || "Service charge", qty: 1, unitPrice: total }];
    }

    const set = {
      invoiceNo: inv.invoiceNumber,
      items,
      subtotal: Number(inv.subtotal) || items.reduce((s, i) => s + i.qty * i.unitPrice, 0),
      discount: Number(inv.discount) || 0,
      tax: Number(inv.tax ?? inv.taxAmount) || 0,
      total,
      dueDate: inv.dueDate || addDays(inv.issueDate || inv.createdAt || new Date(), DUE_DAYS),
      status: LEGACY_STATUS[inv.paymentStatus] || inv.status || "Unpaid",
    };

    try {
      await Invoice.collection.updateOne({ _id: inv._id }, { $set: set });
    } catch (err) {
      if (err.code !== 11000) throw err;
      await Invoice.collection.updateOne({ _id: inv._id }, { $set: { ...set, invoiceNo: `${inv.invoiceNumber}-C` } });
    }
  }
};

// Invoices made before the fix have no invoiceNumber. Give them one, so only no invoice holds a null.
const backfillInvoiceNumbers = async () => {
  const missing = await Invoice.collection
    .find({ invoiceNo: { $type: "string" }, invoiceNumber: null })
    .toArray();

  for (const inv of missing) {
    try {
      await Invoice.collection.updateOne({ _id: inv._id }, { $set: { invoiceNumber: inv.invoiceNo } });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
};

let running = null;

const runSync = async () => {
  await removeEarlyInvoices();
  await normalizeLegacyInvoices();
  await backfillInvoiceNumbers();
  await alignInvoiceCounter();

  const completed = await Booking.find({ status: /^completed$/i }).select("_id bookingId").lean();
  if (!completed.length) return 0;

  const have = new Set(
    (await Invoice.distinct("booking", { booking: { $in: completed.map((b) => b._id) } })).map(String)
  );

  let created = 0;
  for (const b of completed) {
    if (have.has(String(b._id))) continue;
    try {
      await createInvoiceFromBooking(b._id);
      created += 1;
    } catch (err) {
      const key = String(b._id);
      if (!/already exists/i.test(err.message) && !reported.has(key)) {
        reported.add(key);
        console.error(`Invoice not created for booking ${b.bookingId || key}: ${err.message}`);
      }
    }
  }
  return created;
};

// One sync at a time. Whoever completes a job, the invoice is created
// (PRD: generated automatically upon service completion).
const syncInvoicesForCompletedBookings = () => {
  if (!running) {
    running = runSync()
      .catch((err) => {
        console.error("Invoice sync failed:", err.message);
        return 0;
      })
      .finally(() => {
        running = null;
      });
  }
  return running;
};

const backgroundJob = require("../utils/backgroundJob");
const kickInvoiceSync = backgroundJob(syncInvoicesForCompletedBookings, 15000, "invoice sync");

module.exports = { createInvoiceFromBooking, syncInvoicesForCompletedBookings, kickInvoiceSync };