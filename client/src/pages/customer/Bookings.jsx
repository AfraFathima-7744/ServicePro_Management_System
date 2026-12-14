import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BookingStatusBadge from "../../components/customer/BookingStatusBadge";
import { getMyBookings } from "../../services/bookingService";
import { normalizeBookingStatus } from "../../utils/bookingStatus";
import { formatDate } from "../../utils/format";
import {
  CalendarDays,
  Clock,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Search,
  Star,
} from "lucide-react";

const Bookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load bookings.");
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
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">My Bookings</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          View scheduled technician appointments, status milestones, and sign-offs.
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

      {!loading && !error && bookings.length === 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CalendarDays size={32} />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
            No Active Bookings Scheduled
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Once you accept a quotation, your service appointment will appear here
            with live dispatch tracking and technician details.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 shadow-md shadow-blue-600/25"
            >
              <Search size={14} />
              <span>Browse Services</span>
            </Link>
          </div>
        </div>
      )}

      {!loading && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isCompleted =
              normalizeBookingStatus(booking.status) === "completed";
            const isSignedOff = Boolean(
              booking.customerSignedOff || booking.signoff === "Signed Off"
            );
            const isIssueFlagged = booking.signoff === "Issue Flagged";

            return (
              <div
                key={booking._id}
                className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-emerald-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-slate-950/80"
              >
                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {booking.service?.name || "Service Appointment"}
                      </h2>
                      <BookingStatusBadge status={booking.status} />
                      {isCompleted && isIssueFlagged && (
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300 dark:border dark:border-red-800/40">
                          Issue Flagged
                        </span>
                      )}
                      {isCompleted && isSignedOff && !isIssueFlagged && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border dark:border-emerald-800/40">
                          Signed Off
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={13} className="text-emerald-600 dark:text-emerald-400" />
                        Date: {formatDate(booking.preferredDate)}
                      </span>
                      {booking.preferredTime && (
                        <span className="flex items-center gap-1.5">
                          <Clock size={13} className="text-blue-500 dark:text-blue-400" />
                          Time: {booking.preferredTime}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-slate-400 dark:text-slate-600">
                        •
                      </span>
                      <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <ShieldCheck size={14} />
                        Verified Technician Dispatch
                      </span>
                    </div>

                    {booking.address && (
                      <div className="flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin size={13} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                        <span className="truncate max-w-md">{booking.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isCompleted && !booking.hasExistingReview && (
                      <Link
                        to={`/customer/bookings/${booking._id}/review`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600 active:scale-95"
                      >
                        <Star size={13} className="fill-white" />
                        <span>Review Service</span>
                      </Link>
                    )}
                    <Link
                      to={`/customer/bookings/${booking._id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                    >
                      <span>View Booking</span>
                      <ArrowRight size={14} />
                    </Link>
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

export default Bookings;
