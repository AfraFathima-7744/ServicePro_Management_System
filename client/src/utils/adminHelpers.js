import api from "../services/api";

export const parseSkills = (text) => {
  const seen = new Set();
  return String(text || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => {
      const key = s.toLowerCase();
      if (!s || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

export const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(String(email).trim());

export const isValidPhone = (phone) => /^[0-9+\-\s]{7,15}$/.test(String(phone).trim());

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

    export const REQUEST_STATUS = {
  submitted: { label: "Submitted", cls: "bg-blue-100 text-blue-700" },
  under_review: { label: "Under review", cls: "bg-amber-100 text-amber-700" },
  quotation_sent: { label: "Quotation sent", cls: "bg-violet-100 text-violet-700" },
  accepted: { label: "Accepted", cls: "bg-green-100 text-green-700" },
  booking_confirmed: { label: "Booking confirmed", cls: "bg-cyan-100 text-cyan-700" },
  in_progress: { label: "In progress", cls: "bg-orange-100 text-orange-700" },
  completed: { label: "Completed", cls: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-700" },
};

export const REQUEST_STEPS = [
  "submitted",
  "under_review",
  "quotation_sent",
  "accepted",
  "booking_confirmed",
  "in_progress",
  "completed",
];

export const requestLabel = (r) =>
  r.requestId || `#${String(r._id).slice(-6).toUpperCase()}`;

const API_ORIGIN = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");

export const imageSrc = (path) =>
  /^(https?:|data:)/.test(path) ? path : `${API_ORIGIN}/${String(path).replace(/^\/+/, "")}`;

// Change the label if your client uses a different currency
export const CURRENCY = "LKR";

export const formatAmount = (n) =>
  Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const money = (n) => `${CURRENCY} ${formatAmount(n)}`;

// Same formula the server uses for quotation totals
export const calcTotals = (quote = {}) => {
  const items = Array.isArray(quote.items) ? quote.items : [];

  if (items.length === 0) {
    const flat = Number(quote.amount) || 0;
    return { subtotal: flat, discountAmount: 0, taxAmount: 0, total: flat };
  }

  const subtotal = items.reduce(
    (sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0),
    0
  );
  const discountAmount = (subtotal * (Number(quote.discountPercent) || 0)) / 100;
  const taxAmount = ((subtotal - discountAmount) * (Number(quote.taxPercent) || 0)) / 100;
  return { subtotal, discountAmount, taxAmount, total: subtotal - discountAmount + taxAmount };
};

export const QUOTE_STATUS = {
  Draft: "bg-slate-100 text-slate-700",
  Sent: "bg-blue-100 text-blue-700",
  Accepted: "bg-green-100 text-green-700",
  Rejected: "bg-red-100 text-red-700",
  Expired: "bg-amber-100 text-amber-700",
};

export const customerName = (request) =>
  request?.customer
    ? `${request.customer.firstName} ${request.customer.lastName}`
    : "Deleted user";

const pad = (n) => String(n).padStart(2, "0");

export const toDateInput = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

export const BOOKING_STATUS = {
  Pending: { label: "Needs scheduling", cls: "bg-slate-100 text-slate-700" },
  Confirmed: { label: "Scheduled", cls: "bg-blue-100 text-blue-700" },
  Assigned: { label: "Assigned", cls: "bg-violet-100 text-violet-700" },
  "In Progress": { label: "In progress", cls: "bg-orange-100 text-orange-700" },
  Completed: { label: "Completed", cls: "bg-green-100 text-green-700" },
  Cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-700" },
};

export const BUSY_STATUSES = ["Confirmed", "Assigned", "In Progress"];

export const dayKey = (date) => toDateInput(date);

export const formatTime = (date) =>
  new Date(date).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export const toTimeInput = (date) => {
  const d = new Date(date);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const combineDateTime = (dateStr, timeStr) => new Date(`${dateStr}T${timeStr}:00`);

export const parseTimeText = (text) => {
  const m = String(text || "").match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  if (!m) return "09:00";
  let h = Number(m[1]);
  const ap = m[3]?.toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  if (h > 23) return "09:00";
  return `${pad(h)}:${m[2]}`;
};

export const addHoursToTime = (timeStr, hours) => {
  const [h, m] = timeStr.split(":").map(Number);
  const total = Math.min(h * 60 + m + Math.round(Number(hours || 1) * 60), 23 * 60 + 59);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};

export const bookingRequest = (booking) => booking?.quotation?.request || null;

export const findEmployeeConflict = (bookings, employeeId, bookingId, start, end) =>
  bookings.find(
    (b) =>
      b._id !== bookingId &&
      b.employee?._id === employeeId &&
      BUSY_STATUSES.includes(b.status) &&
      new Date(b.scheduledStart) < new Date(end) &&
      new Date(b.scheduledEnd) > new Date(start)
  ) || null;

export const skillKey = (s) =>
  String(s ?? "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

const hasWords = (text, part) => Boolean(part) && ` ${text} `.includes(` ${part} `);
const sameArea = (a, b) => Boolean(a) && Boolean(b) && (a === b || hasWords(a, b) || hasWords(b, a));

const serviceSkillKeys = (service) => [
  ...new Set(
    [service?.category?.name, service?.name, ...(service?.requiredSkills || [])]
      .map(skillKey)
      .filter(Boolean)
  ),
];

export const canDoService = (service, employee) => {
  const needed = serviceSkillKeys(service);
  if (needed.length === 0) return true;
  const have = (employee?.skills || []).map(skillKey).filter(Boolean);
  return have.some((h) => needed.some((n) => sameArea(h, n)));
};

export const requiredSkillsFor = (service) =>
  [service?.category?.name, ...(service?.requiredSkills || [])].filter(Boolean);

export const missingSkills = (service, employee) =>
  canDoService(service, employee)
    ? []
    : [service?.category?.name || service?.name || "a matching skill"];

export const INVOICE_STATUS = {
  Unpaid: "bg-amber-100 text-amber-700",
  "Partially Paid": "bg-blue-100 text-blue-700",
  Paid: "bg-green-100 text-green-700", 
};

export const PAYMENT_METHODS = ["Cash", "Bank Transfer", "Card Reference"];

export const isOverdue = (invoice) => {
  if(invoice.status === "Paid") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(invoice.dueDate) < today;
};

export const invoiceRequest = (invoice) => invoice?.booking?.quotation?.request || null;