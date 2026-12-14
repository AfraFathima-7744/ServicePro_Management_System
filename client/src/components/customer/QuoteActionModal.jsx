import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

const QuoteActionModal = ({
  action,
  onConfirm,
  onCancel,
  loading = false,
}) => {
  const isAccept = action === "accept";

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onCancel?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [loading, onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-action-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800">
        {/* Close */}
        <div className="flex items-start justify-between">
          <div
            className={`rounded-2xl p-3 ${
              isAccept
                ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                : "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400"
            }`}
          >
            <AlertTriangle size={22} />
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-500"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="mt-5">
          <h2
            id="quote-action-title"
            className="text-xl font-bold text-slate-900 dark:text-white"
          >
            {isAccept
              ? "Accept Quotation?"
              : "Reject Quotation?"}
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
            {isAccept
              ? "Are you sure you want to accept this quotation? This action will lock in the price and allow you to confirm your booking appointment."
              : "Are you sure you want to reject this quotation? This action cannot be easily undone."}
          </p>
        </div>

        {/* Actions */}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-md active:scale-95 transition ${
              isAccept
                ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25"
                : "bg-red-600 hover:bg-red-700 shadow-red-600/25"
            }`}
          >
            {loading
              ? "Processing..."
              : isAccept
                ? "Yes, Accept Quotation"
                : "Yes, Reject Quotation"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuoteActionModal;
