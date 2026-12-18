import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Star,
  ArrowRight,
  User,
  Trash2,
  CalendarDays,
  Sparkles,
} from "lucide-react";
import ConfirmModal from "../../components/common/ConfirmModal";
import { getMyReviews, deleteReview } from "../../services/reviewService";
import { formatDate } from "../../utils/format";
import {
  resolveReviewService,
  resolveReviewEmployee,
  getEmployeeDisplayName,
  getReviewBookingId,
  getReviewBookingRef,
  getReviewStatusMeta,
} from "../../utils/reviewStatus";

const CustomerReviews = () => {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewToDelete, setReviewToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadReviews = async () => {
      try {
        const data = await getMyReviews();
        setReviews(data.reviews || []);
      } catch (err) {
        console.error("Failed to load reviews:", err);
        setError(err.response?.data?.message || "Failed to load reviews.");
      } finally {
        setLoading(false);
      }
    };

    loadReviews();
  }, []);

  const handleConfirmDelete = async () => {
    if (!reviewToDelete || deleting) return;
    try {
      setDeleting(true);
      await deleteReview(reviewToDelete._id);
      setReviews((prev) => prev.filter((item) => item._id !== reviewToDelete._id));
      toast.success("Review deleted successfully.");
      setReviewToDelete(null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete review.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          My Reviews & Feedback
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          View ratings and service feedback submitted for completed technician visits.
        </p>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && reviews.length === 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-950/60 dark:text-amber-400">
            <Star size={32} />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
            No Reviews Submitted Yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            After a booking is completed, you can submit star ratings and detailed
            reviews to help us maintain top-tier service standards.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              to="/customer/bookings"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
            >
              <span>View Past Bookings</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((review) => {
            const service = resolveReviewService(review);
            const employee = resolveReviewEmployee(review);
            const employeeName = getEmployeeDisplayName(employee);
            const bookingId = getReviewBookingId(review.booking);
            const bookingRef = getReviewBookingRef(review.booking);
            const statusMeta = getReviewStatusMeta(review.status);

            return (
              <div
                key={review._id}
                className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:shadow-md hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-slate-950/80"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {service?.name || "Service Review"}
                    </h2>
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                      <User size={13} className="text-indigo-500 dark:text-indigo-400 shrink-0" />
                      <span>
                        Technician:{" "}
                        <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                          {employeeName || "Not assigned"}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    {review.featured && review.status === "approved" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 border border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/40">
                        <Sparkles size={11} />
                        <span>Featured</span>
                      </span>
                    )}
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={17}
                      className={
                        i < review.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-200 dark:text-slate-700"
                      }
                    />
                  ))}
                  <span className="ml-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                    {review.rating}.0 / 5.0
                  </span>
                </div>

                <p className="mt-2.5 whitespace-pre-line text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  "{review.comment}"
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4 text-slate-500 dark:text-slate-400">
                    {bookingRef && (
                      <span className="font-mono">
                        Booking: {bookingRef}
                      </span>
                    )}
                    {review.createdAt && (
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} className="text-slate-400" />
                        <span>{formatDate(review.createdAt)}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    {bookingId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/customer/bookings/${bookingId}`)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40 transition cursor-pointer"
                      >
                        <span>View Details</span>
                        <ArrowRight size={13} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReviewToDelete(review)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/60 cursor-pointer"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(reviewToDelete)}
        title="Delete Review"
        message={
          reviewToDelete
            ? `Are you sure you want to delete your ${reviewToDelete.rating}-star review for "${
                resolveReviewService(reviewToDelete)?.name || "this service"
              }"? This action cannot be undone.`
            : ""
        }
        confirmText={deleting ? "Deleting..." : "Delete Review"}
        cancelText="Keep Review"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setReviewToDelete(null)}
      />
    </div>
  );
};

export default CustomerReviews;
