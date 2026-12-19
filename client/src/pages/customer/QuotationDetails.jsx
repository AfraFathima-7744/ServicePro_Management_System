import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import QuotationBreakdownCard from "../../components/customer/QuotationBreakdownCard";
import QuoteActionModal from "../../components/customer/QuoteActionModal";
import {
  acceptQuotation,
  getQuotationById,
  rejectQuotation,
} from "../../services/quotationService";

const QuotationDetails = () => {
  const { quotationId } = useParams();
  const navigate = useNavigate();
  const [quotation, setQuotation] = useState(null);
  const [action, setAction] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getQuotationById(quotationId);
      setQuotation(data.quotation);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load quotation.");
    } finally {
      setLoading(false);
    }
  }, [quotationId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  const handleConfirm = async () => {
    if (!quotation || !action) return;
    setSubmitting(true);

    try {
      if (action === "accept") {
        await acceptQuotation(quotation._id);
        toast.success("Quotation accepted. Your booking has been created.");
        navigate("/customer/bookings");
      } else {
        await rejectQuotation(quotation._id);
        toast.success("Quotation rejected.");
        navigate("/customer/quotations");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed.");
    } finally {
      setSubmitting(false);
      setAction(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 font-sans">
        <div className="h-6 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      </div>
    );
  }
  if (error || !quotation) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 font-sans">
        <Link
          to="/customer/quotations"
          className="inline-block text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← Back to Quotations & Pricing
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <span>{error || "Quotation not found."}</span>
          <button
            type="button"
            onClick={load}
            className="self-start sm:self-auto rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl font-sans">
      <Link
        to="/customer/quotations"
        className="mb-6 inline-block text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
      >
        ← Back to Quotations & Pricing
      </Link>

      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        Quotation Details
      </h1>
      <p className="mt-1 mb-6 text-sm text-slate-500 dark:text-slate-400 font-mono">
        {quotation._id}
      </p>

      <QuotationBreakdownCard
        quotation={quotation}
        onAccept={() => setAction("accept")}
        onReject={() => setAction("reject")}
      />

      {action && (
        <QuoteActionModal
          action={action}
          onConfirm={handleConfirm}
          onCancel={() => setAction(null)}
          loading={submitting}
        />
      )}
    </div>
  );
};

export default QuotationDetails;
