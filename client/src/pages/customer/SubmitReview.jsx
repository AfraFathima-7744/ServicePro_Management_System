import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import StarRating from "../../components/customer/StarRating";
import { getBookingById } from "../../services/bookingService";
import { submitReview } from "../../services/reviewService";
import {
  getBookingStatusLabel,
  normalizeBookingStatus,
} from "../../utils/bookingStatus";
import { formatDate } from "../../utils/format";

const SubmitReview = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchBooking = useCallback(async () => {
    if (!bookingId) return;
    try {
      setLoading(true);
      setFetchError("");
      const data = await getBookingById(bookingId);
      setBooking(data.booking);
    } catch (err) {
      setFetchError(
        err.response?.data?.message || "Failed to load booking details."
      );
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchBooking();
    });
    return () => {
      active = false;
    };
  }, [fetchBooking]);

  const isCompleted =
    normalizeBookingStatus(booking?.status) === "completed";
  const alreadyReviewedService = Boolean(booking?.hasExistingReview);
  const canSubmitReview = isCompleted && !alreadyReviewedService;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (alreadyReviewedService) {
      toast.error(
        booking?.hasBookingReview
          ? "You have already submitted a review for this booking."
          : `You have already submitted a review for ${
              booking?.service?.name || "this service"
            }.`
      );
      return;
    }

    if (rating < 1 || rating > 5) {
      toast.error("Please select a rating from 1 to 5.");
      return;
    }

    const trimmedReview = review.trim();

    if (!trimmedReview) {
      toast.error("Please enter your review.");
      return;
    }

    if (trimmedReview.length < 10) {
      toast.error("Review must contain at least 10 characters.");
      return;
    }

    if (trimmedReview.length > 1000) {
      toast.error("Review cannot exceed 1000 characters.");
      return;
    }

    try {
      setSubmitting(true);
      await submitReview(bookingId, rating, trimmedReview);
      toast.success("Review submitted! Sent to admin for approval before public display.");
      navigate("/customer/reviews");
    } catch (err) {
      if (err.response?.status === 409) {
        setBooking((prev) =>
          prev ? { ...prev, hasExistingReview: true } : prev
        );
      }
      toast.error(err.response?.data?.message || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl font-sans">
      <Link
        to="/customer/bookings"
        className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 inline-block"
      >
        ← Back to Bookings
      </Link>

      <div className="mt-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Leave a Review
        </h1>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Share your experience with the completed service.
        </p>
      </div>

      {loading && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 animate-pulse">
          <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-800 rounded"></div>
          <div className="mt-4 h-3 w-1/2 bg-slate-100 dark:bg-slate-800 rounded"></div>
        </div>
      )}

      {fetchError && (
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={fetchBooking}
            className="self-start sm:self-auto rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !fetchError && booking && (
        <>
          {/* Booking Information */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-bold text-slate-900 dark:text-white">
              Service Details
            </h2>

            <div className="mt-4 space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Service
                </p>

                <p className="mt-1 font-bold text-slate-900 dark:text-white">
                  {booking.service?.name || "Service Appointment"}
                </p>
              </div>

              {booking.employee && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Assigned Technician
                  </p>

                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {`${booking.employee.firstName || ""} ${booking.employee.lastName || ""}`.trim()}
                  </p>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Service Date
                </p>

                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {booking.preferredDate ? formatDate(booking.preferredDate) : "N/A"} ({booking.preferredTime || ""})
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Status
                </p>

                <p className="mt-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                  {getBookingStatusLabel(booking.status)}
                </p>
              </div>
            </div>
          </div>

          {!isCompleted && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
              Reviews can only be submitted once the service status is marked as completed (Current status: <span className="font-bold">{getBookingStatusLabel(booking.status)}</span>).
            </div>
          )}

          {isCompleted && alreadyReviewedService && (
            <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-xs text-blue-900 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
              <p className="font-medium leading-relaxed">
                {booking.hasBookingReview
                  ? "You have already submitted a review for this booking."
                  : `You have already submitted a review for ${
                      booking.service?.name || "this service"
                    }. Only one review per service is allowed.`}
              </p>
              <Link
                to="/customer/reviews"
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-blue-600 px-3.5 py-2 font-bold text-white transition hover:bg-blue-700"
              >
                View My Reviews
              </Link>
            </div>
          )}

          {/* Review Form */}
          <form
            onSubmit={handleSubmit}
            className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Rating */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Your Rating
              </label>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                How would you rate this service?
              </p>

              <div className="mt-3">
                <StarRating
                  value={rating}
                  onChange={setRating}
                  disabled={submitting || !canSubmitReview}
                />
              </div>

              {rating > 0 && (
                <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-300">
                  {rating} out of 5 stars
                </p>
              )}
            </div>

            {/* Comment */}
            <div className="mt-6">
              <label
                htmlFor="review"
                className="block text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200"
              >
                Your Review
              </label>

              <textarea
                id="review"
                value={review}
                onChange={(event) => setReview(event.target.value)}
                rows={6}
                maxLength={1000}
                placeholder="Tell us about the workmanship, punctuality, and overall experience..."
                disabled={submitting || !canSubmitReview}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
              />

              <div className="mt-1 text-right text-xs text-slate-500 dark:text-slate-400">
                {review.length}/1000
              </div>
            </div>

            {/* Notice */}
            <div className="mt-5 rounded-xl bg-blue-50 p-4 dark:bg-blue-950/40 dark:border dark:border-blue-900/50">
              <p className="text-xs text-blue-800 dark:text-blue-300">
                Your review will be sent to the administrator for verification. Once approved, it will be showcased publicly on the homepage.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting || !canSubmitReview}
              className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 transition"
            >
              {submitting ? "Submitting Review..." : "Submit Review"}
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default SubmitReview;
