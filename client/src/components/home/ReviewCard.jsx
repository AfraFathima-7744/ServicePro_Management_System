import { Star, CheckCircle, Quote } from "lucide-react";

const ReviewCard = ({ review }) => {
  if (!review) return null;

  const initials = review.customerName
    ? review.customerName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "CU";

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-slate-950/80">
      <div>
        {/* Rating and Quote Icon */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={16}
                className={
                  star <= (review.rating || 5)
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-200 dark:text-slate-700"
                }
              />
            ))}
          </div>
          <Quote size={20} className="text-blue-100 dark:text-slate-800" />
        </div>

        {/* Comment */}
        <p className="mt-4 text-sm leading-relaxed text-slate-700 italic dark:text-slate-300">
          "{review.comment}"
        </p>
      </div>

      {/* Customer Info */}
      <div className="mt-6 flex items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 text-xs font-bold text-white shadow-sm">
          {initials}
        </div>

        <div>
          <div className="flex items-center gap-1.5">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {review.customerName}
            </h4>
            <span title="Verified Customer">
              <CheckCircle size={14} className="text-blue-600 dark:text-blue-400" />
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {review.serviceName || review.service?.name || "Verified Service"}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ReviewCard;
