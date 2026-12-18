import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  CheckCircle2,
  Clock3,
  Search,
  CreditCard,
  ArrowRight,
  Receipt,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { getMyInvoices } from "../../services/invoiceService";
import PaymentModal from "../../components/customer/PaymentModal";
import { formatDate, formatMoney, normalizeInvoice } from "../../utils/format";

const ONLINE_PAYMENT_ENABLED = false;

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [payingInvoice, setPayingInvoice] = useState(null);

  const fetchInvoicesData = useCallback(async () => {
    const data = await getMyInvoices();
    return data.invoices || (Array.isArray(data) ? data : []);
  }, []);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchInvoicesData();
      setInvoices(list);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load invoices.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchInvoicesData()
      .then((list) => {
        if (active) {
          setInvoices(list);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || "Failed to load invoices.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchInvoicesData]);

  const getStatusBadge = (status) => {
    switch (status) {
      case "Paid":
        return {
          label: "Paid",
          className:
            "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border dark:border-emerald-800/40",
          icon: CheckCircle2,
        };

      case "Partially Paid":
        return {
          label: "Partially Paid",
          className:
            "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-400 dark:border dark:border-amber-800/40",
          icon: Clock3,
        };

      default:
        return {
          label: "Unpaid",
          className:
            "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400 dark:border dark:border-red-800/40",
          icon: Clock3,
        };
    }
  };

  const normalizedInvoices = invoices.map((inv) => normalizeInvoice(inv));

  const filteredInvoices = normalizedInvoices.filter((inv) => {
    const q = searchQuery.toLowerCase();
    const invNum = (inv.invoiceNo || "").toLowerCase();
    const serviceName = (
      inv.service?.name ||
      inv.items?.[0]?.description ||
      ""
    ).toLowerCase();
    const bookingId = (inv.booking?.bookingId || "").toLowerCase();
    const status = (inv.status || "").toLowerCase();
    return (
      invNum.includes(q) ||
      serviceName.includes(q) ||
      bookingId.includes(q) ||
      status.includes(q)
    );
  });

  return (
    <div className="font-sans space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            My Invoices
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            View your service invoices, payment balances, and print receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search Bar */}
      {invoices.length > 0 && (
        <div className="relative max-w-md">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search by invoice number, service, or booking ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
          />
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400">
          <AlertCircle size={20} className="shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Failed to load invoices</p>
            <p className="text-xs">{error}</p>
          </div>
          <button
            type="button"
            onClick={load}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredInvoices.length === 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Receipt size={28} />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
            {invoices.length === 0
              ? "No invoices found"
              : "No matching invoices found"}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {invoices.length === 0
              ? "Invoices are generated automatically once a service booking is completed."
              : "Try searching with a different invoice number or service keyword."}
          </p>
          {invoices.length === 0 ? (
            <Link
              to="/customer/bookings"
              className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition"
            >
              <span>View Bookings</span>
              <ArrowRight size={14} />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-6 inline-flex rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              Clear Search
            </button>
          )}
        </div>
      )}

      {/* Invoices List */}
      {!loading && !error && filteredInvoices.length > 0 && (
        <div className="space-y-4">
          {filteredInvoices.map((inv) => {
            const statusInfo = getStatusBadge(inv.status);
            const StatusIcon = statusInfo.icon;

            const bookingRef =
              inv.booking?.bookingId ||
              (inv.booking?._id
                ? `BK-${String(inv.booking._id).slice(-6).toUpperCase()}`
                : "N/A");

            const serviceTitle =
              inv.service?.name ||
              inv.items?.[0]?.description ||
              "General Service";

            return (
              <div
                key={inv._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 shrink-0">
                      <FileText size={22} />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-bold text-slate-900 dark:text-white font-mono">
                          {inv.invoiceNo}
                        </h2>
                      </div>

                      <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {serviceTitle}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        <span>Booking: {bookingRef}</span>
                        {inv.quotation?.quoteId && (
                          <>
                            <span>•</span>
                            <span>Quote: {inv.quotation.quoteId}</span>
                          </>
                        )}
                        <span>•</span>
                        <span>Issued: {formatDate(inv.createdAt)}</span>
                        {inv.dueDate && (
                          <>
                            <span>•</span>
                            <span>Due: {formatDate(inv.dueDate)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 sm:gap-6 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">
                        Total
                      </p>
                      <p className="font-bold text-slate-900 dark:text-white font-heading text-sm">
                        {formatMoney(inv.total)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">
                        Balance Due
                      </p>
                      <p
                        className={`font-bold font-heading text-sm ${
                          inv.balance > 0
                            ? "text-red-600 dark:text-red-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {formatMoney(inv.balance)}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.className}`}
                    >
                      <StatusIcon size={14} />
                      {statusInfo.label}
                    </span>

                    <div className="flex items-center gap-2">
                      {ONLINE_PAYMENT_ENABLED && !inv.isPaid && inv.balance > 0 && (
                        <button
                          type="button"
                          onClick={() => setPayingInvoice(inv)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 cursor-pointer"
                        >
                          <CreditCard size={14} />
                          <span>Pay</span>
                        </button>
                      )}

                      <Link
                        to={`/customer/invoices/${inv._id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-center text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition"
                      >
                        <span>View Details</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Standard Payment Checkout Modal */}
      <PaymentModal
        open={Boolean(payingInvoice)}
        invoice={payingInvoice}
        onClose={() => setPayingInvoice(null)}
        onSuccess={(updatedInvoice) => {
          setInvoices((prev) =>
            prev.map((item) =>
              item._id === updatedInvoice._id ? updatedInvoice : item
            )
          );
        }}
      />
    </div>
  );
};

export default Invoices;
