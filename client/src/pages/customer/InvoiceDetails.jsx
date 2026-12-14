import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Printer,
  Download,
  Loader2,
  CreditCard,
  Phone,
  Mail,
  MapPin,
  AlertCircle,
  FileCheck2,
} from "lucide-react";
import {
  downloadInvoicePdf,
  getInvoiceDetails,
} from "../../services/invoiceService";
import { getContactDetails } from "../../services/contactService";
import { notifyNotificationsChanged } from "../../services/notificationService";
import PaymentModal from "../../components/customer/PaymentModal";
import {
  formatDate,
  formatMoney,
  fullName,
  normalizeInvoice,
} from "../../utils/format";
import logoLight from "../../assets/images/logo-light.png";
import logoDark from "../../assets/images/logo-dark.png";

const InvoiceDetails = () => {
  const { invoiceId } = useParams();
  const [searchParams] = useSearchParams();
  const [invoice, setInvoice] = useState(null);
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPayModal, setShowPayModal] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const fetchInvoice = useCallback(async () => {
    const data = await getInvoiceDetails(invoiceId);
    return data.invoice;
  }, [invoiceId]);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [invData, contactRes] = await Promise.all([
        fetchInvoice(),
        getContactDetails().catch(() => null),
      ]);
      setInvoice(invData);
      if (contactRes?.contact) setContact(contactRes.contact);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load invoice details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    let printTimer = null;

    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        setError("");
        return Promise.all([
          fetchInvoice(),
          getContactDetails().catch(() => null),
        ]);
      })
      .then((results) => {
        if (!active || !results) return;
        const [invData, contactRes] = results;
        setInvoice(invData);
        if (contactRes?.contact) setContact(contactRes.contact);
        setError("");
        if (invData?._id && String(invData._id) !== String(invoiceId)) {
          notifyNotificationsChanged();
        }
        if (searchParams.get("print") === "true") {
          printTimer = setTimeout(() => {
            window.print();
          }, 600);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message || "Failed to load invoice details."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (printTimer) clearTimeout(printTimer);
    };
  }, [fetchInvoice, invoiceId, searchParams]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 font-sans">
        <div className="h-6 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900" />
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 font-sans">
        <Link
          to="/customer/invoices"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          <ArrowLeft size={16} />
          Back to Invoices
        </Link>
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400">
          <AlertCircle size={22} className="shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load invoice</p>
            <p className="mt-1 text-xs">{error || "Invoice not found."}</p>
          </div>
          <button
            type="button"
            onClick={load}
            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const inv = normalizeInvoice(invoice);

  const bookingRef =
    inv.booking?.bookingId ||
    (inv.booking?._id
      ? `BK-${String(inv.booking._id).slice(-6).toUpperCase()}`
      : "N/A");

  const quoteRef = inv.quotation?.quoteId || "";
  const emp = inv.employee;
  const completedDate =
    inv.booking?.completedAt || inv.booking?.serviceCompletedAt || null;
  const empName =
    emp && `${emp.firstName || ""} ${emp.lastName || ""}`.trim()
      ? `${emp.firstName || ""} ${emp.lastName || ""}`.trim()
      : "";

  const statusBadge = inv.isPaid
    ? {
        label: "Paid",
        classes:
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border dark:border-emerald-800/40 print:border print:border-emerald-600 print:bg-emerald-50 print:text-emerald-800",
        Icon: CheckCircle2,
      }
    : inv.isPartiallyPaid
    ? {
        label: "Partially Paid",
        classes:
          "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 dark:border dark:border-amber-800/40 print:border print:border-amber-600 print:bg-amber-50 print:text-amber-800",
        Icon: Clock3,
      }
    : {
        label: "Unpaid",
        classes:
          "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300 dark:border dark:border-red-800/40 print:border print:border-red-600 print:bg-red-50 print:text-red-800",
        Icon: Clock3,
      };

  const StatusIcon = statusBadge.Icon;

  return (
    <div className="mx-auto max-w-4xl font-sans print:max-w-none print:m-0 print:p-0">
      {/* Top Action Bar (Hidden during print) */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <Link
          to="/customer/invoices"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          <ArrowLeft size={16} />
          <span>Back to Invoices</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Download PDF Button */}
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={async () => {
              if (downloadingPdf) return;
              setDownloadingPdf(true);
              try {
                await downloadInvoicePdf(inv._id, inv.invoiceNo);
                toast.success("Invoice PDF downloaded.");
              } catch (err) {
                toast.error(
                  err.response?.data?.message || "Failed to download invoice PDF."
                );
              } finally {
                setDownloadingPdf(false);
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed active:scale-95 cursor-pointer"
          >
            {downloadingPdf ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Download size={15} />
            )}
            <span>{downloadingPdf ? "Generating PDF..." : "Download PDF"}</span>
          </button>

          {/* Print Button */}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 active:scale-95 cursor-pointer"
          >
            <Printer size={15} />
            <span>Print Invoice</span>
          </button>

          {/* Pay Online Button */}
          {!inv.isPaid && inv.balance > 0 && (
            <button
              type="button"
              onClick={() => setShowPayModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/30 transition hover:bg-emerald-700 active:scale-95 cursor-pointer"
            >
              <CreditCard size={15} />
              <span>Pay Now (Online)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Printable Invoice Sheet */}
      <div className="print-invoice-sheet overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 print:m-0 print:overflow-visible print:rounded-none print:border-none print:bg-white print:p-0 print:shadow-none print:text-black">
        {/* Printable Header Section */}
        <div className="border-b border-slate-200 p-6 sm:p-8 dark:border-slate-800 print:border-b-2 print:border-slate-300 print:px-2 print:py-2.5">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between print:gap-4">
            <div>
              {/* Official Company Logo */}
              <div className="flex items-center">
                <img
                  src={logoLight}
                  alt="ServicePro - Verified Experts"
                  className="h-9 sm:h-11 w-auto object-contain block dark:hidden print:!block print:!h-8"
                />
                <img
                  src={logoDark}
                  alt="ServicePro - Verified Experts"
                  className="h-9 sm:h-11 w-auto object-contain hidden dark:block print:!hidden"
                />
              </div>

              <div className="mt-3 space-y-0.5 text-xs text-slate-500 dark:text-slate-400 print:mt-1.5 print:text-[10px] print:leading-tight print:text-slate-600">
                <p className="font-semibold text-slate-700 dark:text-slate-300 print:text-black">
                  {contact?.companyName || "ServicePro Verified Experts & Management"}
                </p>
                {contact?.legalName && <p>{contact.legalName}</p>}
                {contact?.address && <p>{contact.address}</p>}
                {(contact?.supportEmail || contact?.email || contact?.phone) && (
                  <p>
                    {[contact.supportEmail || contact.email, contact.phone]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                )}
              </div>
            </div>

            <div className="sm:text-right print:text-right">
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 print:text-[9px] print:text-slate-500">
                Official Tax Invoice
              </span>
              <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white font-mono print:mt-0.5 print:text-xl print:text-black">
                {inv.invoiceNo}
              </h1>

              <div className="mt-3 flex items-center sm:justify-end print:mt-1.5 print:justify-end gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold print:px-2.5 print:py-0.5 print:text-[10px] ${statusBadge.classes}`}
                >
                  <StatusIcon size={14} className="print:w-3 print:h-3" />
                  <span>{statusBadge.label}</span>
                </span>
              </div>

              <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono print:mt-1.5 print:space-y-0.5 print:text-[10px] print:leading-tight print:text-slate-600">
                <p>Date Issued: {formatDate(inv.createdAt)}</p>
                {inv.dueDate && <p>Due Date: {formatDate(inv.dueDate)}</p>}
                {inv.paidAt && <p>Paid On: {formatDate(inv.paidAt)}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Customer & Service Metadata */}
        <div className="grid gap-6 border-b border-slate-200 p-6 sm:grid-cols-2 sm:p-8 dark:border-slate-800 print:grid-cols-2 print:gap-4 print:border-b print:border-slate-300 print:px-2 print:py-2.5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 print:text-[9px] print:text-slate-500">
              Billed To
            </p>
            <p className="mt-1 text-base font-bold text-slate-900 dark:text-white print:mt-0.5 print:text-sm print:text-black">
              {fullName(inv.customer) || "Valued Customer"}
            </p>
            <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300 print:mt-1 print:space-y-0.5 print:text-[11px] print:leading-tight print:text-slate-700">
              {inv.customer?.email && (
                <p className="flex items-center gap-1.5">
                  <Mail size={13} className="text-slate-400 print:hidden" />
                  <span>{inv.customer.email}</span>
                </p>
              )}
              {inv.customer?.phone && (
                <p className="flex items-center gap-1.5">
                  <Phone size={13} className="text-slate-400 print:hidden" />
                  <span>{inv.customer.phone}</span>
                </p>
              )}
              {inv.booking?.address && (
                <p className="flex items-start gap-1.5">
                  <MapPin
                    size={13}
                    className="text-slate-400 shrink-0 mt-0.5 print:hidden"
                  />
                  <span>{inv.booking.address}</span>
                </p>
              )}
            </div>
          </div>

          <div className="sm:text-right print:text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 print:text-[9px] print:text-slate-500">
              Service Details
            </p>
            <p className="mt-1 text-base font-bold text-slate-900 dark:text-white print:mt-0.5 print:text-sm print:text-black">
              {inv.service?.name ||
                inv.items?.[0]?.description ||
                "General Maintenance Service"}
            </p>
            <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300 font-mono print:mt-1 print:space-y-0.5 print:text-[11px] print:leading-tight print:text-slate-700">
              <p>Booking ID: {bookingRef}</p>
              {quoteRef && <p>Quotation Ref: {quoteRef}</p>}
              {inv.booking?.preferredDate && (
                <p>
                  Scheduled: {formatDate(inv.booking.preferredDate)}{" "}
                  {inv.booking.preferredTime
                    ? `(${inv.booking.preferredTime})`
                    : ""}
                </p>
              )}
              {completedDate && (
                <p>Completed On: {formatDate(completedDate)}</p>
              )}
            </div>
          </div>
        </div>

        {/* Service Completed By (Employee Name, Mobile, Email) */}
        {emp && (
          <div className="border-b border-slate-200 px-6 py-5 sm:px-8 dark:border-slate-800 print:border-b print:border-slate-300 print:px-2 print:py-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between print:flex-row print:items-center print:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 print:text-[9px] print:text-slate-500">
                  Service Completed By
                </p>
                <p className="mt-0.5 text-sm font-bold capitalize text-slate-900 dark:text-white print:text-xs print:text-black">
                  {empName || "Assigned Technician"}
                </p>
              </div>

              {(emp.phone || emp.email) && (
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300 print:text-[10px] print:text-slate-700">
                  {emp.phone && (
                    <a
                      href={`tel:${emp.phone}`}
                      className="inline-flex items-center gap-1.5 font-mono hover:text-blue-600 dark:hover:text-blue-400 print:text-black print:no-underline"
                    >
                      <Phone size={12} className="text-slate-400 print:hidden" />
                      <span>{emp.phone}</span>
                    </a>
                  )}
                  {emp.email && (
                    <a
                      href={`mailto:${emp.email}`}
                      className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 print:text-black print:no-underline"
                    >
                      <Mail size={12} className="text-slate-400 print:hidden" />
                      <span>{emp.email}</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Itemized Service Table */}
        <div className="p-6 sm:p-8 print:px-2 print:py-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 print:text-[10px] print:text-slate-700 mb-4 print:mb-1.5">
            Line Items & Charges
          </h2>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-400 dark:border-slate-800 dark:text-slate-500 print:border-b print:border-slate-300 print:text-[10px] print:text-slate-700">
                  <th className="pb-3 print:pb-1.5">Description</th>
                  <th className="pb-3 text-center print:pb-1.5">Qty</th>
                  <th className="pb-3 text-right print:pb-1.5">Unit Price</th>
                  <th className="pb-3 text-right print:pb-1.5">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 print:divide-slate-200">
                {inv.items.length > 0 ? (
                  inv.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-4 text-sm font-semibold text-slate-800 dark:text-slate-200 print:py-1.5 print:text-xs print:text-black">
                        {item.description}
                      </td>
                      <td className="py-4 text-center text-sm text-slate-600 dark:text-slate-400 print:py-1.5 print:text-xs print:text-black">
                        {item.qty}
                      </td>
                      <td className="py-4 text-right text-sm text-slate-600 dark:text-slate-400 font-mono print:py-1.5 print:text-xs print:text-black">
                        {formatMoney(item.unitPrice)}
                      </td>
                      <td className="py-4 text-right text-sm font-bold text-slate-900 dark:text-white font-mono print:py-1.5 print:text-xs print:text-black">
                        {formatMoney(item.lineTotal)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-4 text-sm font-semibold text-slate-800 dark:text-slate-200 print:py-1.5 print:text-xs print:text-black">
                      {inv.service?.name || "Maintenance Service Fulfillment"}
                    </td>
                    <td className="py-4 text-center text-sm text-slate-600 dark:text-slate-400 print:py-1.5 print:text-xs print:text-black">
                      1
                    </td>
                    <td className="py-4 text-right text-sm text-slate-600 dark:text-slate-400 font-mono print:py-1.5 print:text-xs print:text-black">
                      {formatMoney(inv.total)}
                    </td>
                    <td className="py-4 text-right text-sm font-bold text-slate-900 dark:text-white font-mono print:py-1.5 print:text-xs print:text-black">
                      {formatMoney(inv.total)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Financial Calculation Breakdown */}
          <div className="mt-8 ml-auto max-w-sm space-y-2.5 rounded-2xl bg-slate-50 p-5 dark:bg-slate-800/50 print:mt-3 print:max-w-xs print:space-y-1 print:rounded-none print:bg-transparent print:p-0 print:pt-2 print:border-t print:border-slate-300">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 print:text-[11px] print:text-slate-700">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono print:text-black">
                {formatMoney(inv.subtotal)}
              </span>
            </div>

            {inv.discount > 0 && (
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 print:text-[11px] print:text-slate-700">
                <span>Discount</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono print:text-emerald-700">
                  -{formatMoney(inv.discount)}
                </span>
              </div>
            )}

            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 print:text-[11px] print:text-slate-700">
              <span>Tax (VAT / GST)</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono print:text-black">
                {formatMoney(inv.tax)}
              </span>
            </div>

            <div className="border-t border-slate-200 pt-2.5 dark:border-slate-700 print:border-t print:border-slate-300 print:pt-1.5">
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-slate-900 dark:text-white print:text-xs print:text-black">
                  Total Amount
                </span>
                <span className="text-lg font-black text-slate-900 dark:text-white font-heading print:text-sm print:text-black">
                  {formatMoney(inv.total)}
                </span>
              </div>
            </div>

            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 print:text-[11px] print:text-slate-700">
              <span>Amount Paid</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono print:text-emerald-700">
                {formatMoney(inv.amountPaid)}
              </span>
            </div>

            <div className="border-t border-slate-200/80 pt-2 dark:border-slate-700/80 print:pt-1.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 print:text-[11px] print:text-black">
                  Balance Due
                </span>
                <span
                  className={`text-base font-black font-heading print:text-sm ${
                    inv.balance > 0
                      ? "text-red-600 dark:text-red-400 print:text-red-700"
                      : "text-emerald-600 dark:text-emerald-400 print:text-emerald-700"
                  }`}
                >
                  {formatMoney(inv.balance)}
                </span>
              </div>
            </div>
          </div>

          {/* Recorded Payments History (payments[]) */}
          {inv.payments.length > 0 && (
            <div className="mt-8 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-800/30 print:mt-3 print:rounded-lg print:border print:border-slate-300 print:bg-transparent print:p-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 print:mb-1.5 print:text-[10px] print:text-slate-700 mb-3">
                Recorded Payments
              </h3>
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-left text-xs print:text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 dark:border-slate-700 dark:text-slate-500 print:border-slate-300 print:text-slate-700">
                      <th className="pb-2 font-bold uppercase print:pb-1">Payment Ref</th>
                      <th className="pb-2 font-bold uppercase print:pb-1">Date</th>
                      <th className="pb-2 font-bold uppercase print:pb-1">Method</th>
                      <th className="pb-2 font-bold uppercase print:pb-1">Reference</th>
                      <th className="pb-2 text-right font-bold uppercase print:pb-1">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 print:divide-slate-200">
                    {inv.payments.map((payment, idx) => (
                      <tr key={payment._id || payment.paymentNo || idx}>
                        <td className="py-2.5 font-mono font-semibold text-slate-800 dark:text-slate-200 print:py-1 print:text-black">
                          {payment.paymentNo || `PAY-${idx + 1}`}
                        </td>
                        <td className="py-2.5 text-slate-600 dark:text-slate-400 print:py-1 print:text-black">
                          {formatDate(payment.date || payment.createdAt)}
                        </td>
                        <td className="py-2.5 text-slate-700 dark:text-slate-300 print:py-1 print:text-black">
                          {payment.method || "Recorded Payment"}
                        </td>
                        <td className="py-2.5 font-mono text-slate-500 dark:text-slate-400 print:py-1 print:text-black">
                          {payment.referenceNo || "—"}
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 print:py-1 print:text-emerald-700">
                          {formatMoney(payment.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Payment Method Footnote (when paid) */}
          {inv.isPaid && (
            <div className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 print:mt-2.5 print:px-3 print:py-1.5 print:text-[11px] print:bg-slate-50 print:text-slate-700">
              <FileCheck2
                size={16}
                className="text-emerald-600 dark:text-emerald-400 shrink-0 print:w-3.5 print:h-3.5"
              />
              <span>
                Payment settled in full via{" "}
                {inv.paymentMethod || "Online Card Payment"}{" "}
                {inv.paidAt ? `on ${formatDate(inv.paidAt)}` : ""}.
              </span>
            </div>
          )}

          {/* Invoice Terms & Sign-off */}
          <div className="mt-8 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 print:mt-3 print:border-t print:border-slate-300 print:pt-2.5 print:text-[10px] print:leading-snug print:text-slate-500">
            <p className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 print:text-black">
              Payment Terms & Guarantee
            </p>
            <p className="mt-1 leading-relaxed print:mt-0.5">
              This invoice serves as the official receipt for certified property
              maintenance work completed under ServicePro Quality Assurance. All
              workmanship is covered by our 30-Day Service Guarantee.
            </p>
          </div>
        </div>
      </div>

      {/* Standard Payment Checkout Modal */}
      <PaymentModal
        open={showPayModal}
        invoice={invoice}
        onClose={() => setShowPayModal(false)}
        onSuccess={(updatedInvoice) => setInvoice(updatedInvoice)}
      />
    </div>
  );
};

export default InvoiceDetails;
