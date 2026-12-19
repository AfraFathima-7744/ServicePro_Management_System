import { getStatusLabel } from "../../utils/requestStatus";

const RequestStatusBadge = ({ status }) => {
  const styles = {
    submitted:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:border dark:border-slate-700",

    under_review:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-400 dark:border dark:border-amber-800/40",

    quotation_sent:
      "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 dark:border dark:border-blue-800/40",

    accepted:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border dark:border-emerald-800/40",

    booking_confirmed:
      "bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 dark:border dark:border-purple-800/40",

    in_progress:
      "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300 dark:border dark:border-orange-800/40",

    completed:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border dark:border-emerald-800/40",

    cancelled:
      "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400 dark:border dark:border-red-800/40",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
      }`}
    >
      {getStatusLabel(status)}
    </span>
  );
};

export default RequestStatusBadge;
