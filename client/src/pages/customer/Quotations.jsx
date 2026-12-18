import { useCallback, useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import QuotationStatusBadge from "../../components/customer/QuotationStatusBadge";
import {
  getQuotationStatus,
  isVisibleCustomerQuotation,
} from "../../utils/quotationStatus";
import { getMyQuotations } from "../../services/quotationService";
import { formatDate, formatMoney } from "../../utils/format";
import {
  FileCheck2,
  Clock,
  ArrowRight,
} from "lucide-react";

const Quotations = () => {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyQuotations();
      const visibleQuotations = (data.quotations || []).filter(
        isVisibleCustomerQuotation
      );
      setQuotations(visibleQuotations);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load quotations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Quotations & Pricing
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Review official itemized cost estimates provided for your service requests.
        </p>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={load}
            className="self-start sm:self-auto rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && quotations.length === 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <FileCheck2 size={32} />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
            No Quotations Available Yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            When our specialists review your service inquiry, a transparent cost
            breakdown and schedule quotation will appear here.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              to="/customer/requests/new"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
            >
              <span>Submit a Request</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && quotations.length > 0 && (
        <div className="space-y-4">
          {quotations.map((quote) => {
            const effectiveStatus = getQuotationStatus(quote.status, quote.validUntil);
            const expired = effectiveStatus === "expired";
            const rejected = effectiveStatus === "rejected";

            return (
              <div
                key={quote._id}
                className="group rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs transition hover:shadow-md hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-slate-950/80"
              >
                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                        ID: {quote._id?.slice(-8)}
                      </span>
                      <QuotationStatusBadge
                        status={quote.status}
                        validUntil={quote.validUntil}
                      />
                    </div>

                    <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {quote.service?.name || "Service Quotation"}
                    </h2>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-indigo-500 dark:text-indigo-400" />
                        {rejected
                          ? `Responded: ${formatDate(quote.respondedAt || quote.updatedAt)}`
                          : expired
                          ? `Expired: ${formatDate(quote.validUntil)}`
                          : `Valid until: ${formatDate(quote.validUntil)}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 border-t md:border-t-0 pt-4 md:pt-0 border-slate-100 dark:border-slate-800">
                    <div className="text-left sm:text-right">
                      <p className="text-xs uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">
                        Quoted Amount
                      </p>
                      <p className="text-2xl font-black text-slate-900 dark:text-white font-heading">
                        {formatMoney(quote.amount)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/customer/quotations/${quote._id}`)
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700 active:scale-95 shrink-0 cursor-pointer"
                    >
                      <span>
                        {effectiveStatus === "pending" ? "Review & Respond" : "View Details"}
                      </span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Quotations;
