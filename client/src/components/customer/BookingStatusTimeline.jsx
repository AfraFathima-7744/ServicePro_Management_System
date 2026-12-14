import { Check, Circle } from "lucide-react";
import {
  bookingStatuses,
  normalizeBookingStatus,
} from "../../utils/bookingStatus";

const BookingStatusTimeline = ({ currentStatus }) => {
  const normStatus = normalizeBookingStatus(currentStatus);

  const steps = [
    {
      status: bookingStatuses.PENDING,
      label: "Pending",
      description: "Your booking request is waiting for confirmation.",
    },
    {
      status: bookingStatuses.CONFIRMED,
      label: "Confirmed",
      description: "Your booking has been confirmed.",
    },
    {
      status: bookingStatuses.ASSIGNED,
      label: "Employee Assigned",
      description: "A field employee has been assigned.",
    },
    {
      status: bookingStatuses.IN_PROGRESS,
      label: "In Progress",
      description: "The service is currently being carried out.",
    },
    {
      status: bookingStatuses.COMPLETED,
      label: "Completed",
      description: "The service has been completed.",
    },
  ];

  const currentIndex = steps.findIndex(
    (step) => step.status === normStatus
  );

  const isCancelled = normStatus === bookingStatuses.CANCELLED;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
        Booking Progress
      </h2>

      {isCancelled ? (
        <div className="mt-5 rounded-lg bg-red-50 p-4 dark:bg-red-950/40 dark:border dark:border-red-900/50">
          <p className="font-medium text-red-700 dark:text-red-400">
            Booking Cancelled
          </p>

          <p className="mt-1 text-sm text-red-600 dark:text-red-300">
            This booking has been cancelled.
          </p>
        </div>
      ) : (
        <div className="mt-6">
          {steps.map((step, index) => {
            const isCompleted = index < currentIndex;
            const isCurrent = index === currentIndex;
            const isFuture = index > currentIndex;

            return (
              <div
                key={step.status}
                className="relative flex gap-4"
              >
                {/* Vertical Line */}
                {index !== steps.length - 1 && (
                  <div
                    className={`absolute left-3 top-7 h-full w-0.5 ${
                      index < currentIndex
                        ? "bg-blue-600"
                        : "bg-slate-200 dark:bg-slate-800"
                    }`}
                  />
                )}

                {/* Icon */}
                <div className="relative z-10">
                  {isCompleted ? (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white">
                      <Check size={16} />
                    </div>
                  ) : isCurrent ? (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-blue-600 bg-white dark:bg-slate-900">
                      <Circle
                        size={10}
                        className="fill-blue-600 text-blue-600 dark:fill-blue-400 dark:text-blue-400"
                      />
                    </div>
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900">
                      <Circle
                        size={10}
                        className="text-slate-300 dark:text-slate-600"
                      />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="pb-8">
                  <p
                    className={`font-medium ${
                      isCurrent
                        ? "text-blue-600 dark:text-blue-400 font-bold"
                        : isFuture
                        ? "text-slate-400 dark:text-slate-500"
                        : "text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {step.label}
                  </p>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BookingStatusTimeline;
