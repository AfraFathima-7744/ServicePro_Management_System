import { CURRENCY, customerName, formatAmount, formatDate, invoiceRequest } from "./adminHelpers";

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));

export const printInvoice = (invoice) => {
  const request = invoiceRequest(invoice);
  const customer = request?.customer;

  const itemRows = invoice.items
    .map(
      (i) => `<tr>
        <td>${esc(i.description)}</td>
        <td class="r">${esc(i.qty)}</td>
        <td class="r">${formatAmount(i.unitPrice)}</td>
        <td class="r">${formatAmount(i.qty * i.unitPrice)}</td>
      </tr>`
    )
    .join("");

  const paymentRows = (invoice.payments || [])
    .map(
      (p) => `<tr>
        <td>${esc(p.paymentNo)}</td>
        <td>${esc(formatDate(p.date))}</td>
        <td>${esc(p.method)}${p.referenceNo ? ` (${esc(p.referenceNo)})` : ""}</td>
        <td class="r">${formatAmount(p.amount)}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>${esc(invoice.invoiceNo)}</title>
<style>
  body{font-family:Arial,sans-serif;color:#0f172a;margin:40px;font-size:13px}
  h1{margin:0;font-size:26px} .muted{color:#64748b}
  .top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px}
  table{width:100%;border-collapse:collapse;margin-top:8px}
  th{background:#f1f5f9;text-align:left;padding:8px;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
  td{padding:8px;border-bottom:1px solid #e2e8f0} .r{text-align:right}
  .totals{margin-left:auto;width:280px;margin-top:16px}
  .totals div{display:flex;justify-content:space-between;padding:4px 0}
  .grand{border-top:2px solid #0f172a;font-weight:bold;font-size:15px;margin-top:4px;padding-top:8px!important}
  h3{margin:28px 0 0;font-size:13px}
  .badge{display:inline-block;border:1px solid #0f172a;border-radius:99px;padding:2px 10px;font-weight:bold;font-size:11px}
</style></head><body>
  <div class="top">
    <div><h1>ServicePro</h1><p class="muted">Tax invoice</p></div>
    <div style="text-align:right">
      <h2 style="margin:0">${esc(invoice.invoiceNo)}</h2>
      <p class="muted">Issued ${esc(formatDate(invoice.createdAt))}<br>Due ${esc(formatDate(invoice.dueDate))}</p>
      <span class="badge">${esc(invoice.status)}</span>
    </div>
  </div>
  <p class="muted" style="margin:0">Billed to</p>
  <p style="margin:2px 0 0"><strong>${esc(customerName(request))}</strong><br>
    ${esc(customer?.email || "")}<br>${esc(request?.address || "")}</p>
  <p class="muted">Booking ${esc(invoice.booking?.bookingId || "")}</p>

  <table><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Unit price</th><th class="r">Amount</th></tr></thead>
  <tbody>${itemRows}</tbody></table>

  <div class="totals">
    <div><span>Subtotal</span><span>${formatAmount(invoice.subtotal)}</span></div>
    <div><span>Discount</span><span>- ${formatAmount(invoice.discount)}</span></div>
    <div><span>Tax</span><span>${formatAmount(invoice.tax)}</span></div>
    <div class="grand"><span>Total (${esc(CURRENCY)})</span><span>${formatAmount(invoice.total)}</span></div>
    <div><span>Paid</span><span>${formatAmount(invoice.amountPaid)}</span></div>
    <div><strong>Balance due</strong><strong>${formatAmount(invoice.balance)}</strong></div>
  </div>

  ${
    paymentRows
      ? `<h3>Payments received</h3>
         <table><thead><tr><th>Receipt</th><th>Date</th><th>Method</th><th class="r">Amount</th></tr></thead>
         <tbody>${paymentRows}</tbody></table>`
      : ""
  }
</body></html>`;

  const win = window.open("", "_blank", "width=860,height=960");
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
  return true;
};