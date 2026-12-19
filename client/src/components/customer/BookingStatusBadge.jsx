import { getBookingStatusLabel, normalizeBookingStatus } from "../../utils/bookingStatus";

const BookingStatusBadge = ({ status }) => {
  const norm = normalizeBookingStatus(status);
  const styles = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-400 dark:border dark:border-amber-800/40",
    confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 dark:border dark:border-blue-800/40",
    assigned: "bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 dark:border dark:border-purple-800/40",
    in_progress: "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300 dark:border dark:border-orange-800/40",
    completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border dark:border-emerald-800/40",
    cancelled: "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400 dark:border dark:border-red-800/40",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[norm] || styles.pending
      }`}
    >
      {getBookingStatusLabel(status)}
    </span>
  );
};

export default BookingStatusBadge;
