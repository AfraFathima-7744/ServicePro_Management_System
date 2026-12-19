import { COMPANY, LOGO } from "../config/adminBrand";
import { CURRENCY } from "./adminHelpers";
import { getCompanyContact } from "../services/companyService";

// The invoice is handed to the customer: show the employee's phone number on it?
const SHOW_EMPLOYEE_PHONE = true;

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const amount = (n) => {
  const v = Number(n) || 0;
  return `${CURRENCY} ${v.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const day = (value) => (value ? new Date(value).toLocaleDateString("en-GB") : "—");

const firstWith = (key, ...candidates) =>
  candidates.find((c) => c && typeof c === "object" && c[key]) || null;

const fullName = (u) => (u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : "");

const STATUS_STYLE = {
  Unpaid: { label: "Payment Pending", color: "#EA580C", bg: "#FFF7ED", border: "#FDBA74" },
  "Partially Paid": { label: "Partially Paid", color: "#2563EB", bg: "#EFF6FF", border: "#93C5FD" },
  Paid: { label: "Paid in Full", color: "#16A34A", bg: "#F0FDF4", border: "#86EFAC" },
  Overdue: { label: "Overdue", color: "#DC2626", bg: "#FEF2F2", border: "#FCA5A5" },
};

/* ---------- company details: contact from the database, the rest from adminBrand.js ---------- */

let contactCache = { at: 0, data: null };

const fetchContact = async () => {
  if (contactCache.data && Date.now() - contactCache.at < 5 * 60 * 1000) return contactCache.data;

  try {
    const res = await Promise.race([
      getCompanyContact(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 5000)),
    ]);
    contactCache = { at: Date.now(), data: res.data?.data || {} };
    return contactCache.data;
  } catch {
    return {}; // the sheet still prints, with whatever adminBrand.js has
  }
};

const loadCompany = async () => {
  const db = await fetchContact();
  return {
    name: db.name || COMPANY.name,
    legal: COMPANY.legal,
    address: db.address || COMPANY.address || "",
    email: db.email || COMPANY.email || "",
    phone: db.phone || COMPANY.phone || "",
    terms: COMPANY.terms,
  };
};

/* ---------- the invoice data ---------- */

const read = (invoice) => {
  const booking = invoice.booking && typeof invoice.booking === "object" ? invoice.booking : null;
  const quote = booking?.quotation && typeof booking.quotation === "object" ? booking.quotation : null;
  const request = quote?.request && typeof quote.request === "object" ? quote.request : null;

  const customer = firstWith("firstName", invoice.customer, booking?.customer, request?.customer, quote?.customer);
  const service = firstWith("name", invoice.service, booking?.service, request?.service, quote?.service);

  const servedBy = invoice.servedBy?.name
    ? invoice.servedBy
    : booking?.employee && typeof booking.employee === "object" && booking.employee.firstName
      ? { name: fullName(booking.employee), employeeId: "", phone: booking.employee.phone || "" }
      : null;

  const payments = Array.isArray(invoice.payments) ? invoice.payments : [];
  const total = Number(invoice.total) || 0;
  const paid = Number(invoice.amountPaid ?? payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)) || 0;
  const balance = Number(invoice.balance ?? Math.max(0, total - paid)) || 0;

  const items = (Array.isArray(invoice.items) ? invoice.items : []).map((i) => ({
    description: i.description || "Service charge",
    qty: Number(i.qty) || 1,
    unitPrice: Number(i.unitPrice) || 0,
  }));

  const overdue =
    invoice.status !== "Paid" &&
    invoice.dueDate &&
    new Date(invoice.dueDate) < new Date(new Date().setHours(0, 0, 0, 0));

  return {
    invoiceNo: invoice.invoiceNo || invoice.invoiceNumber || "—",
    issued: invoice.createdAt,
    due: invoice.dueDate,
    status: overdue ? "Overdue" : invoice.status || "Unpaid",
    customerName: customer ? fullName(customer) : "—",
    customerEmail: customer?.email || "",
    customerPhone: customer?.phone || "",
    serviceName: service?.name || items[0]?.description || "Service",
    bookingId: booking?.bookingId || "N/A",
    servedBy,
    items,
    subtotal: Number(invoice.subtotal) || items.reduce((s, i) => s + i.qty * i.unitPrice, 0),
    discount: Number(invoice.discount) || 0,
    tax: Number(invoice.tax) || 0,
    total,
    paid,
    balance,
    payments,
  };
};

/* ---------- the printed sheet ---------- */

const render = (d, company) => {
  const style = STATUS_STYLE[d.status] || STATUS_STYLE.Unpaid;
  const logo = `${window.location.origin}${LOGO.onLight}`;

  // only lines that have something to show, so no stray separators
  const contactLine = [company.email, company.phone].filter(Boolean).join(" • ");

  const rows = d.items
    .map(
      (i) => `<tr>
        <td>${esc(i.description)}</td>
        <td class="c">${i.qty}</td>
        <td class="r">${amount(i.unitPrice)}</td>
        <td class="r b">${amount(i.qty * i.unitPrice)}</td>
      </tr>`
    )
    .join("");

  const paymentRows = d.payments
    .map(
      (p) => `<tr>
        <td>${esc(p.paymentNo || "—")}</td>
        <td>${day(p.date)}</td>
        <td>${esc(p.method || "")}${p.referenceNo ? ` · ${esc(p.referenceNo)}` : ""}</td>
        <td class="r b">${amount(p.amount)}</td>
      </tr>`
    )
    .join("");

  const served = d.servedBy
    ? `<div>
        <div class="label">SERVICED BY</div>
        <div class="big">${esc(d.servedBy.name)}</div>
        ${d.servedBy.employeeId ? `<div class="muted">Employee ID: ${esc(d.servedBy.employeeId)}</div>` : ""}
        ${SHOW_EMPLOYEE_PHONE && d.servedBy.phone ? `<div class="muted">${esc(d.servedBy.phone)}</div>` : ""}
      </div>`
    : "";

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${esc(d.invoiceNo)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", -apple-system, Roboto, Arial, sans-serif; color: #0F172A; font-size: 13px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { max-width: 760px; margin: 0 auto; padding: 8px; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 18px; border-bottom: 1px solid #E2E8F0; }
  .logo { height: 46px; display: block; margin-bottom: 14px; }
  .co b { display: block; font-size: 13px; }
  .co span { display: block; color: #475569; font-size: 12px; line-height: 1.55; }
  .right { text-align: right; }
  .kicker { font-size: 10.5px; letter-spacing: .14em; font-weight: 700; color: #64748B; }
  .no { font-size: 28px; font-weight: 800; margin: 4px 0 10px; letter-spacing: -.01em; }
  .pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; color: ${style.color}; background: ${style.bg}; border: 1px solid ${style.border}; }
  .dates { margin-top: 10px; color: #64748B; font-size: 11.5px; line-height: 1.6; }
  .two { display: flex; justify-content: space-between; gap: 24px; padding: 18px 0; border-bottom: 1px solid #E2E8F0; }
  .two > div { flex: 1; }
  .two > .right { text-align: right; }
  .label { font-size: 10.5px; letter-spacing: .12em; font-weight: 700; color: #64748B; margin-bottom: 6px; }
  .big { font-size: 16px; font-weight: 700; margin-bottom: 3px; }
  .muted { color: #475569; font-size: 12px; line-height: 1.6; }
  h3 { font-size: 11px; letter-spacing: .12em; color: #64748B; margin: 22px 0 8px; }
  table { width: 100%; border-collapse: collapse; }
  thead th { text-align: left; font-size: 10.5px; letter-spacing: .08em; font-weight: 700; padding: 10px 0; border-top: 1px solid #E2E8F0; border-bottom: 1px solid #E2E8F0; }
  tbody td { padding: 12px 0; border-bottom: 1px solid #F1F5F9; vertical-align: top; }
  .c { text-align: center; } .r { text-align: right; } .b { font-weight: 600; }
  thead th.c { text-align: center; } thead th.r { text-align: right; }
  .totals { width: 46%; margin: 14px 0 0 auto; }
  .totals div { display: flex; justify-content: space-between; padding: 6px 0; font-size: 12.5px; color: #334155; }
  .totals .grand { border-top: 1px solid #CBD5E1; margin-top: 6px; padding-top: 12px; font-size: 15px; font-weight: 800; color: #0F172A; }
  .totals .paid { color: #16A34A; }
  .totals .due { border-top: 1px solid #E2E8F0; padding-top: 12px; font-weight: 800; font-size: 14px; }
  .terms { margin-top: 28px; padding-top: 16px; border-top: 1px solid #E2E8F0; }
  .terms p { margin: 0; color: #475569; font-size: 11.5px; line-height: 1.6; }
  .pay { margin-top: 18px; }
  .pay table td, .pay table th { font-size: 11.5px; }
</style></head>
<body onload="setTimeout(function(){window.focus();window.print();},350)">
<div class="sheet">
  <div class="top">
    <div class="co">
      <img class="logo" src="${logo}" alt="ServicePro" onerror="this.style.display='none'">
      <b>${esc(company.name)}</b>
      ${company.legal ? `<span>${esc(company.legal)}</span>` : ""}
      ${company.address ? `<span>${esc(company.address)}</span>` : ""}
      ${contactLine ? `<span>${esc(contactLine)}</span>` : ""}
    </div>
    <div class="right">
      <div class="kicker">OFFICIAL TAX INVOICE</div>
      <div class="no">${esc(d.invoiceNo)}</div>
      <span class="pill">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
        ${esc(style.label)}
      </span>
      <div class="dates">Date Issued: ${day(d.issued)}<br>Due Date: ${day(d.due)}</div>
    </div>
  </div>

  <div class="two">
    <div>
      <div class="label">BILLED TO</div>
      <div class="big">${esc(d.customerName)}</div>
      ${d.customerEmail ? `<div class="muted">${esc(d.customerEmail)}</div>` : ""}
      ${d.customerPhone ? `<div class="muted">${esc(d.customerPhone)}</div>` : ""}
    </div>
    ${served}
    <div class="right">
      <div class="label">SERVICE DETAILS</div>
      <div class="big">${esc(d.serviceName)}</div>
      <div class="muted">Booking ID: ${esc(d.bookingId)}</div>
    </div>
  </div>

  <h3>LINE ITEMS &amp; CHARGES</h3>
  <table>
    <thead><tr><th>DESCRIPTION</th><th class="c">QTY</th><th class="r">UNIT PRICE</th><th class="r">TOTAL</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>

  <div class="totals">
    <div><span>Subtotal</span><span>${amount(d.subtotal)}</span></div>
    ${d.discount > 0 ? `<div><span>Discount</span><span>- ${amount(d.discount)}</span></div>` : ""}
    <div><span>Tax (VAT / GST)</span><span>${amount(d.tax)}</span></div>
    <div class="grand"><span>Total Amount</span><span>${amount(d.total)}</span></div>
    <div class="paid"><span>Amount Paid</span><span>${amount(d.paid)}</span></div>
    <div class="due" style="color:${d.balance > 0 ? "#DC2626" : "#16A34A"}"><span>BALANCE DUE</span><span>${amount(d.balance)}</span></div>
  </div>

  ${
    d.payments.length
      ? `<div class="pay"><h3>PAYMENTS RECEIVED</h3>
    <table><thead><tr><th>RECEIPT</th><th>DATE</th><th>METHOD</th><th class="r">AMOUNT</th></tr></thead>
    <tbody>${paymentRows}</tbody></table></div>`
      : ""
  }

  <div class="terms">
    <div class="label">PAYMENT TERMS &amp; GUARANTEE</div>
    <p>${esc(company.terms)}</p>
  </div>
</div>
</body></html>`;
};

// Returns true when the print window opened, false when the browser blocked it.
// The window opens at once (so the pop-up is allowed) and fills in when the company details arrive.
export const printInvoice = (invoice, payments) => {
  const win = window.open("", "_blank", "width=900,height=1100");
  if (!win) return false;

  win.document.write(
    '<!doctype html><title>Invoice</title><body style="font-family:Segoe UI,Arial,sans-serif;padding:32px;color:#475569">Preparing the invoice...</body>'
  );
  win.document.close();

  const data = read(payments ? { ...invoice, payments } : invoice);

  loadCompany().then((company) => {
    if (win.closed) return;
    win.document.open();
    win.document.write(render(data, company));
    win.document.close();
  });

  return true;
};

// The earlier file may have been imported under another name
export const printInvoiceSheet = printInvoice;
export const printInvoiceDocument = printInvoice;
export const invoicePrint = printInvoice;
export default printInvoice;