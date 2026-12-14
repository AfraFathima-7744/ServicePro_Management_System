import { useEffect, useState } from "react";
import { Calendar, Clock } from "lucide-react";
import { getScheduleBounds } from "../../utils/requestFormHelpers";

const ScheduleWindowFields = ({
  preferredDate,
  preferredTime,
  errors = {},
  onChange,
  onInvalidSchedule,
  allowPastUnchanged = false,
  initialDate = "",
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const bounds = getScheduleBounds(now);
  const effectiveMinDate =
    allowPastUnchanged && initialDate && initialDate < bounds.minDate
      ? initialDate
      : bounds.minDate;

  const isTodaySelected = preferredDate === bounds.todayDate;
  const minTime = isTodaySelected ? bounds.minTimeForToday : undefined;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Preferred Appointment Window
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Select a future date and time
          {isTodaySelected && !bounds.noTimeLeftToday
            ? ` (earliest available time today: ${bounds.minTimeForToday})`
            : ""}
          .
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <Calendar size={14} className="text-blue-600 dark:text-blue-400" />
            <span>Preferred Date</span>
          </label>
          <input
            type="date"
            name="preferredDate"
            min={effectiveMinDate}
            value={preferredDate}
            onChange={onChange}
            onInvalid={onInvalidSchedule}
            required
            className={`w-full rounded-xl border bg-white py-3 px-4 text-sm text-slate-800 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
              errors.preferredDate
                ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500/60"
                : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700"
            }`}
          />
          {errors.preferredDate && (
            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.preferredDate}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <Clock size={14} className="text-blue-600 dark:text-blue-400" />
            <span>Preferred Time Slot</span>
          </label>
          <input
            type="time"
            name="preferredTime"
            min={minTime}
            value={preferredTime}
            onChange={onChange}
            onInvalid={onInvalidSchedule}
            required
            className={`w-full rounded-xl border bg-white py-3 px-4 text-sm text-slate-800 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
              errors.preferredTime
                ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500/60"
                : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700"
            }`}
          />
          {errors.preferredTime && (
            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
              {errors.preferredTime}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScheduleWindowFields;
