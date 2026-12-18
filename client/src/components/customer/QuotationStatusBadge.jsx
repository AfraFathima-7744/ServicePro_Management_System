import { getQuotationStatus } from "../../utils/quotationStatus";

const QuotationStatusBadge = ({
  status,
  validUntil,
}) => {
  const quotationStatus = getQuotationStatus(
    status,
    validUntil
  );

  const styles = {
    pending:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-400 dark:border dark:border-amber-800/40",

    accepted:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border dark:border-emerald-800/40",

    rejected:
      "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400 dark:border dark:border-red-800/40",

    expired:
      "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:border dark:border-slate-700",
  };

  const labels = {
    pending: "Pending",
    accepted: "Accepted",
    rejected: "Rejected",
    expired: "Expired",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[quotationStatus] || "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
      }`}
    >
      {labels[quotationStatus]}
    </span>
  );
};

export default QuotationStatusBadge;
