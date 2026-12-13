const mongoose = require("mongoose");
const AuditLog = require("../models/AuditLog");
const User = require("../models/User");

// Dev C's collections. If a name or field differs in Compass, change it here only.
const COLLECTIONS = {
  photos: "jobphotos",
  notes: "jobnotes",
  checklist: "checklistitems",
  attendance: "attendances",
  responses: "assignmentresponses",
};
const NOTE_TEXT_FIELDS = ["note", "text", "content", "message", "description", "body"];

// Where uploaded photo files are served from, used when a record keeps only a bare file name
const PHOTO_FOLDER = "/uploads/job-photos/";
const LINK_FIELDS = [
  "url", "imageUrl", "photoUrl", "fileUrl", "path", "filePath", "imagePath", "photoPath",
  "location", "src", "link", "filename", "fileName", "storedName", "image", "photo", "file",
];

const rows = (name, filter, sort = { createdAt: 1 }) =>
  mongoose.connection.collection(name).find(filter).sort(sort).toArray();

const pickText = (doc, fields) => {
  for (const f of fields) {
    if (typeof doc[f] === "string" && doc[f].trim()) return doc[f].trim();
  }
  return "";
};

const stageOf = (value) => {
  const k = String(value || "").toLowerCase().replace(/[\s_-]+/g, "");
  if (k === "before") return "Before";
  if (k === "after") return "After";
  if (k === "inprogress" || k === "during") return "During";
  return "Other";
};

const fullName = (u) => (u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : "");

/* ---------- photos: file link or picture stored in the database ---------- */

const isBinary = (v) => !!v && (Buffer.isBuffer(v) || v._bsontype === "Binary");

const toUrl = (value) => {
  if (/^https?:\/\//i.test(value) || value.startsWith("/")) return value;
  if (value.includes("/")) return `/${value}`;
  return `${PHOTO_FOLDER}${value}`;
};

const linkFrom = (value) => (typeof value === "string" && value.trim() ? toUrl(value.trim()) : "");

const findLink = (doc) => {
  for (const key of LINK_FIELDS) {
    const value = doc[key];
    const direct = linkFrom(value);
    if (direct) return direct;
    if (value && typeof value === "object" && !isBinary(value)) {
      for (const inner of LINK_FIELDS) {
        const nested = linkFrom(value[inner]);
        if (nested) return nested;
      }
    }
  }
  for (const value of Object.values(doc)) {
    if (typeof value === "string" && (/^https?:\/\//i.test(value) || value.startsWith("/uploads"))) {
      return value;
    }
  }
  return "";
};

const bytesOf = (binary) => {
  if (Buffer.isBuffer(binary)) return binary;
  const raw = typeof binary.value === "function" ? binary.value() : binary.buffer;
  return Buffer.from(raw);
};

const findStored = (doc) => {
  const fallbackType = doc.contentType || doc.mimeType || doc.mimetype || "";
  for (const value of Object.values(doc)) {
    if (isBinary(value)) return { buffer: bytesOf(value), contentType: fallbackType };
    if (value && typeof value === "object" && isBinary(value.data)) {
      return {
        buffer: bytesOf(value.data),
        contentType: value.contentType || value.mimetype || fallbackType,
      };
    }
  }
  return null;
};

// Used by the photo route when the picture itself is stored in MongoDB
const getStoredPhoto = async (bookingObjectId, photoId) => {
  if (!/^[a-f\d]{24}$/i.test(String(photoId))) return null;
  const doc = await mongoose.connection
    .collection(COLLECTIONS.photos)
    .findOne({ _id: new mongoose.Types.ObjectId(photoId), booking: bookingObjectId });
  return doc ? findStored(doc) : null;
};

/* ---------- the progress of one booking ---------- */

const buildProgress = async (booking) => {
  const bookingId = booking._id;
  const employee = booking.employee && booking.employee._id ? booking.employee : null;
  const employeeName = fullName(employee) || "The employee";

  const [photoRows, noteRows, checkRows, responseRows, audit, quote] = await Promise.all([
    rows(COLLECTIONS.photos, { booking: bookingId }),
    rows(COLLECTIONS.notes, { booking: bookingId }),
    rows(COLLECTIONS.checklist, { booking: bookingId }, { order: 1 }),
    rows(COLLECTIONS.responses, { booking: bookingId }, { respondedAt: 1 }),
    AuditLog.find({
      recordId: { $in: [bookingId, String(bookingId)] },
      module: { $nin: ["Completion", "Checklist"] },
    })
      .populate("user", "firstName lastName")
      .sort({ createdAt: 1 })
      .lean(),
    booking.quotation
      ? mongoose.connection
          .collection("quotations")
          .findOne({ _id: booking.quotation }, { projection: { respondedAt: 1 } })
      : null,
  ]);

  // Photos: Dev C's records first, then any saved on the booking itself
  const seen = new Set();
  const photos = [];
  photoRows.forEach((p) => {
    const url = findLink(p);
    const stored = url ? false : Boolean(findStored(p));
    const key = url || String(p._id);
    if (seen.has(key)) return;
    seen.add(key);
    photos.push({
      id: String(p._id),
      stage: stageOf(p.stage || p.type),
      at: p.uploadedAt || p.createdAt,
      url,
      stored,
    });
  });
  (booking.photos || []).forEach((p) => {
    if (!p.url || seen.has(p.url)) return;
    seen.add(p.url);
    photos.push({ id: "", stage: stageOf(p.type), at: p.uploadedAt, url: p.url, stored: false });
  });
  const photoStages = new Set(photos.map((p) => p.stage));

  const notes = noteRows.map((n) => ({ text: pickText(n, NOTE_TEXT_FIELDS), at: n.createdAt }));

  const useEmployeeChecklist = checkRows.length > 0;
  const checklist = useEmployeeChecklist
    ? checkRows.map((c) => ({ title: c.title, essential: !!c.essential, status: c.status, completedAt: c.completedAt }))
    : (booking.tasks || []).map((t) => ({ title: t.title, essential: !!t.essential, status: t.status, completedAt: null }));

  // Attendance of the assigned employee around the service day
  let attendance = [];
  if (employee) {
    const base = booking.scheduledStart || booking.serviceStartedAt || booking.createdAt;
    const from = new Date(new Date(base).getTime() - 36 * 3600 * 1000);
    const to = new Date(
      new Date(booking.serviceCompletedAt || booking.scheduledEnd || Date.now()).getTime() + 36 * 3600 * 1000
    );
    attendance = await rows(COLLECTIONS.attendance, { employee: employee._id, clockIn: { $gte: from, $lte: to } }, { clockIn: 1 });
  }

  const responderIds = responseRows.map((r) => r.employee).filter(Boolean);
  const responders = responderIds.length
    ? await User.find({ _id: { $in: responderIds } }).select("firstName lastName").lean()
    : [];
  const nameOf = Object.fromEntries(responders.map((u) => [String(u._id), fullName(u)]));
  const responses = responseRows.map((r) => ({
    employee: nameOf[String(r.employee)] || "Employee",
    response: r.response,
    declineReason: r.declineReason || "",
    respondedAt: r.respondedAt,
    isCurrent: employee ? String(r.employee) === String(employee._id) : false,
  }));
  const current = responses.find((r) => r.isCurrent) || null;

  // Timeline
  const events = [];
  const add = (at, kind, label, detail = "") => {
    if (at) events.push({ at, kind, label, detail });
  };
  add(booking.createdAt, "booking", "Booking created", "From an accepted quotation");
  add(quote?.respondedAt, "quotation", "Customer accepted the quotation");
  audit.forEach((a) =>
    add(a.createdAt, "admin", a.action, [fullName(a.user), a.newValue].filter(Boolean).join(" · "))
  );
  responses.forEach((r) =>
    add(
      r.respondedAt,
      r.response === "Accepted" ? "ok" : "warn",
      `${r.employee} ${r.response === "Accepted" ? "accepted" : "declined"} the job`,
      r.declineReason
    )
  );
  attendance.forEach((s) => {
    add(s.clockIn, "attendance", `${employeeName} clocked in`);
    if (s.clockOut) add(s.clockOut, "attendance", `${employeeName} clocked out`, `${s.workedMinutes || 0} minutes worked`);
  });
  photos.forEach((p) => add(p.at, "photo", `${p.stage} photo uploaded`));
  notes.forEach((n) => add(n.at, "note", "Work note added", n.text.slice(0, 140)));
  checklist.forEach((c) => c.completedAt && add(c.completedAt, "task", `Task completed: ${c.title}`));
  add(booking.serviceStartedAt, "start", "Work started");
  add(booking.serviceCompletedAt, "done", "Work completed");
    add(
    booking.customerSignedOffAt,
    "signoff",
    booking.signoff === "Issue Flagged" ? "Customer reported an issue" : "Customer confirmed the work",
    booking.signoff === "Issue Flagged" ? booking.signoffNote || "" : ""
  );
  events.sort((a, b) => new Date(a.at) - new Date(b.at));

  return {
    booking: {
      _id: booking._id,
      bookingId: booking.bookingId,
      status: booking.status,
      scheduledStart: booking.scheduledStart,
      scheduledEnd: booking.scheduledEnd,
      serviceStartedAt: booking.serviceStartedAt,
      serviceCompletedAt: booking.serviceCompletedAt,
      customerSignedOff: !!booking.customerSignedOff || booking.signoff === "Signed Off",
      issueFlagged: booking.signoff === "Issue Flagged",
      customerSignedOffAt: booking.customerSignedOffAt,
      signoffNote: booking.signoffNote || "",
    },
    employee: employee
      ? { _id: employee._id, name: fullName(employee), phone: employee.phone || "", email: employee.email || "" }
      : null,
    assignment: current,
    responses,
    gate: {
      before: photoStages.has("Before"),
      during: photoStages.has("During"),
      after: photoStages.has("After"),
      note: notes.length > 0,
    },
    checklist: {
      source: useEmployeeChecklist ? "employee" : "booking",
      items: checklist,
      done: checklist.filter((c) => c.status === "Completed").length,
      total: checklist.length,
    },
    photos,
    notes,
    attendance: attendance.map((s) => ({ clockIn: s.clockIn, clockOut: s.clockOut, workedMinutes: s.workedMinutes || 0 })),
    timeline: events,
  };
};



module.exports = { buildProgress, getStoredPhoto };