import { useCallback, useEffect, useState } from "react";
import ReviewCard from "./ReviewCard";
import {
  getApprovedReviews,
  REVIEWS_UPDATED_EVENT,
} from "../../services/publicReviewService";
import { Star, ShieldCheck, ChevronDown, ChevronUp } from "lucide-react";

const Testimonials = () => {
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getApprovedReviews();
      const apiReviews = data.reviews || data.data || [];
      setReviews(apiReviews);
      setReviewStats(data.stats || null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load customer reviews.");
      setReviews([]);
      setReviewStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active) loadReviews();
    };
    Promise.resolve().then(sync);
    window.addEventListener(REVIEWS_UPDATED_EVENT, sync);
    return () => {
      active = false;
      window.removeEventListener(REVIEWS_UPDATED_EVENT, sync);
    };
  }, [loadReviews]);

  const totalVerifiedCount =
    typeof reviewStats?.totalReviews === "number"
      ? reviewStats.totalReviews
      : reviews.length;

  const averageRating =
    reviewStats?.averageRating !== undefined && reviewStats?.averageRating !== null
      ? Number(reviewStats.averageRating).toFixed(1)
      : reviews.length > 0
      ? (
          reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) /
          reviews.length
        ).toFixed(1)
      : null;

  const displayedReviews = showAll ? reviews : reviews.slice(0, 3);

  return (
    <section className="relative overflow-hidden bg-slate-50 py-14 sm:py-16 xl:py-20 dark:bg-[#0b0f19] transition-colors duration-200">
      {/* Decorative vector background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[38rem] w-[38rem] xl:h-[50rem] xl:w-[50rem] rounded-full bg-blue-100/50 blur-3xl dark:bg-blue-600/10" />
      </div>

      <div className="w-full px-6 sm:px-10 lg:px-12 xl:px-16 2xl:px-20">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl xl:text-5xl dark:text-white">
            Trusted by Hundreds of Happy Homeowners
          </h2>

          <p className="mt-3 text-base xl:text-lg text-slate-600 dark:text-slate-300">
            Every review is verified through our completed booking sign-off system.
          </p>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="mt-14 xl:mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:gap-8 2xl:gap-10">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl border border-slate-200/90 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mt-14 rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/30">
            <p className="text-sm font-bold text-red-700 dark:text-red-300">
              {error}
            </p>
            <button
              type="button"
              onClick={loadReviews}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && reviews.length === 0 && (
          <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-950/60 dark:text-amber-400">
              <Star size={24} />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              No Reviews Published Yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Customer reviews will be dynamically showcased here after completing bookings.
            </p>
          </div>
        )}

        {/* Reviews Grid */}
        {!loading && !error && reviews.length > 0 && (
          <>
            <div className="mt-14 xl:mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:gap-8 2xl:gap-10">
              {displayedReviews.map((review) => (
                <ReviewCard key={review._id || review.id} review={review} />
              ))}
            </div>

            {/* See All Reviews Option */}
            {reviews.length > 3 && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAll(!showAll)}
                  className="group inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-6 py-3 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800/80 active:scale-95"
                >
                  <span>
                    {showAll
                      ? "Show Less"
                      : `See All Reviews (${reviews.length})`}
                  </span>
                  {showAll ? (
                    <ChevronUp
                      size={15}
                      className="text-slate-500 transition-transform group-hover:-translate-y-0.5"
                    />
                  ) : (
                    <ChevronDown
                      size={15}
                      className="text-slate-500 transition-transform group-hover:translate-y-0.5"
                    />
                  )}
                </button>
              </div>
            )}
          </>
        )}

        {/* Trust banner below testimonials */}
        <div className="mt-16 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row text-center sm:text-left">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <ShieldCheck size={28} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-base dark:text-white">
                  100% Service Satisfaction Guarantee
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  If you're not completely satisfied with the workmanship, we return and make it right at no cost.
                </p>
              </div>
            </div>

            {averageRating ? (
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black text-slate-900 dark:text-white">
                  {averageRating} / 5
                </span>
                <div className="flex flex-col items-start text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex text-amber-400">
                    {"★".repeat(Math.min(5, Math.max(1, Math.round(Number(averageRating)))))}
                  </div>
                  <span>
                    {`Based on ${totalVerifiedCount.toLocaleString()} Verified Review${
                      totalVerifiedCount === 1 ? "" : "s"
                    }`}
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                100% Verified Customer Reviews
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
