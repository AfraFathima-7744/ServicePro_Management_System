const mongoose = require("mongoose");
const asyncHandler = require("../utils/asyncHandler");

// "contactdetails", "contact_details" and "Contact Details" all match
const COLLECTION_PATTERN = /^contact[\s_-]*details?$/i;
const LOOSE_PATTERN = /contact/i;

// Field names that may hold each value, most likely first
const FIELDS = {
  name: ["companyName", "company", "businessName", "brandName"],
  address: ["address", "companyAddress", "officeAddress", "location", "streetAddress", "fullAddress"],
  email: ["email", "companyEmail", "supportEmail", "contactEmail", "emailAddress", "mail"],
  phone: ["phone", "phoneNumber", "contactNumber", "contactNo", "mobile", "telephone", "tel", "hotline", "whatsapp"],
};

const textOf = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join(", ");
  if (typeof value === "object") {
    return Object.entries(value)
      .filter(([key]) => key !== "_id")
      .map(([, v]) => textOf(v))
      .filter(Boolean)
      .join(", ");
  }
  return "";
};

const pick = (doc, names) => {
  const keys = Object.fromEntries(Object.keys(doc).map((k) => [k.toLowerCase(), k]));
  for (const name of names) {
    const real = keys[name.toLowerCase()];
    if (real) {
      const value = textOf(doc[real]);
      if (value) return value;
    }
  }
  return "";
};

// For collections that keep one row per detail, like { type: "email", value: "..." }
const fromRows = (docs) => {
  const out = {};
  for (const d of docs) {
    const label = String(d.key ?? d.type ?? d.label ?? d.field ?? d.title ?? d.name ?? "").toLowerCase();
    const value = textOf(d.value ?? d.text ?? d.content ?? d.details ?? d.detail ?? "");
    if (!label || !value) continue;

    if (/address|location/.test(label) && !out.address) out.address = value;
    else if (/e-?mail/.test(label) && !out.email) out.email = value;
    else if (/phone|mobile|tel|hotline|contact\s*(no|number)/.test(label) && !out.phone) out.phone = value;
  }
  return out;
};

const readContact = async () => {
  const db = mongoose.connection.db;
  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
  const collection = names.find((n) => COLLECTION_PATTERN.test(n)) || names.find((n) => LOOSE_PATTERN.test(n));
  if (!collection) return { found: false };

  const docs = await db
    .collection(collection)
    .find({})
    .sort({ updatedAt: -1, createdAt: -1, _id: -1 })
    .limit(20)
    .toArray();

  const result = { name: "", address: "", email: "", phone: "" };
  for (const doc of docs) {
    for (const field of Object.keys(result)) {
      if (!result[field]) result[field] = pick(doc, FIELDS[field]);
    }
  }

  const rows = fromRows(docs);
  for (const field of ["address", "email", "phone"]) {
    if (!result[field] && rows[field]) result[field] = rows[field];
  }

  return { found: true, collection, ...result };
};

let cache = { at: 0, data: null };

// @route GET /api/admin/company/contact
const getCompanyContact = asyncHandler(async (req, res) => {
  if (!cache.data || Date.now() - cache.at > 60 * 1000) {
    cache = { at: Date.now(), data: await readContact() };
  }

  const { found, collection, ...contact } = cache.data;
  res.json({ success: true, found, source: collection || null, data: contact });
});

module.exports = { getCompanyContact };