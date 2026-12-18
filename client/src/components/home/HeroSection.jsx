import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Star,
  Clock,
  ArrowRight,
  Search,
} from "lucide-react";
import HeroCarousel from "./HeroCarousel";
import {
  getApprovedReviews,
  REVIEWS_UPDATED_EVENT,
} from "../../services/publicReviewService";

const HeroSection = () => {
  const [reviewStats, setReviewStats] = useState({
    averageRating: null,
    totalReviews: null,
    loading: true,
  });

  useEffect(() => {
    let active = true;

    const syncReviewStats = () => {
      getApprovedReviews()
        .then((data) => {
          if (!active) return;
          const list = data?.reviews || data?.data || [];
          const rawTotal = data?.stats?.totalReviews;
          const totalReviews =
            typeof rawTotal === "number" ? rawTotal : list.length;

          const rawAverage = data?.stats?.averageRating;
          const computedAverage =
            rawAverage !== undefined && rawAverage !== null
              ? Number(rawAverage)
              : list.length > 0
              ? list.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) /
                list.length
              : null;

          setReviewStats({
            averageRating:
              computedAverage !== null && Number.isFinite(computedAverage)
                ? Number(computedAverage.toFixed(1))
                : null,
            totalReviews,
            loading: false,
          });
        })
        .catch(() => {
          if (!active) return;
          setReviewStats((prev) => ({ ...prev, loading: false }));
        });
    };

    syncReviewStats();
    window.addEventListener(REVIEWS_UPDATED_EVENT, syncReviewStats);
    window.addEventListener("focus", syncReviewStats);

    return () => {
      active = false;
      window.removeEventListener(REVIEWS_UPDATED_EVENT, syncReviewStats);
      window.removeEventListener("focus", syncReviewStats);
    };
  }, []);

  const hasReviews =
    typeof reviewStats.totalReviews === "number" &&
    reviewStats.totalReviews > 0 &&
    reviewStats.averageRating !== null;

  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-blue-50/60 via-white to-slate-50 pt-10 pb-0 sm:pt-14 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:-mt-20 lg:pt-28 lg:pb-12 xl:-mt-24 xl:pt-32 xl:pb-14 dark:border-slate-800/80 dark:from-slate-950 dark:via-[#0b0f19] dark:to-slate-950 transition-colors duration-200">
      {/* Background Vector Accents & Glowing Gradient Orbs */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {/* Vector Radial Glows */}
        <div className="absolute -top-32 -left-32 h-[30rem] w-[30rem] xl:h-[45rem] xl:w-[45rem] rounded-full bg-blue-300/25 blur-3xl dark:bg-blue-600/15" />
        <div className="absolute top-1/4 -right-32 h-[34rem] w-[34rem] xl:h-[50rem] xl:w-[50rem] rounded-full bg-cyan-200/20 blur-3xl dark:bg-cyan-500/10" />
        <div className="absolute bottom-0 left-1/3 h-96 w-96 xl:h-[30rem] xl:w-[30rem] rounded-full bg-indigo-200/20 blur-3xl dark:bg-indigo-600/15" />

        {/* Vector Geometric Dot Grid */}
        <svg
          className="absolute top-10 right-10 h-72 w-72 xl:h-96 xl:w-96 text-slate-200/70 dark:text-slate-800/50"
          fill="none"
          viewBox="0 0 200 200"
        >
          <pattern
            id="hero-dots"
            x="0"
            y="0"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="2" fill="currentColor" />
          </pattern>
          <rect width="200" height="200" fill="url(#hero-dots)" />
        </svg>

        {/* Vector Concentric Accent Ring */}
        <svg
          className="absolute -bottom-16 -left-16 h-80 w-80 xl:h-[30rem] xl:w-[30rem] text-blue-200/40 dark:text-blue-900/30"
          viewBox="0 0 300 300"
          fill="none"
        >
          <circle
            cx="150"
            cy="150"
            r="120"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <circle
            cx="150"
            cy="150"
            r="80"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      <div className="pointer-events-none relative z-20 w-full px-6 sm:px-10 lg:px-12 xl:px-16 2xl:px-20">
        <div className="grid items-center lg:grid-cols-12 lg:gap-10 xl:gap-14 2xl:gap-20">
          {/* Left Column: Headline, Copy & CTAs */}
          <div className="pointer-events-auto lg:col-span-6 text-left">
            {/* Main Headline */}
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-5xl xl:text-6xl 2xl:text-7xl lg:leading-[1.12] dark:text-white">
              Precision Home Care,{" "}
              <span className="text-gradient">Engineered to Perfection.</span>
            </h1>

            {/* Subtitle */}
            <p className="mt-6 max-w-2xl xl:max-w-3xl text-base sm:text-lg xl:text-xl leading-relaxed text-slate-600 dark:text-slate-300">
              Effortlessly book reliable service providers, compare transparent
              upfront quotations, and track every service request and booking in
              real time — engineered for a smooth, hassle-free customer
              experience from start to finish.
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 xl:mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/services"
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 px-7 py-4 text-base xl:text-lg font-bold text-white shadow-lg shadow-blue-600/30 transition-all duration-300 hover:shadow-xl hover:shadow-blue-600/40 hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>Explore Services</span>
                <ArrowRight
                  size={18}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>

              <Link
                to="/customer/requests"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-6 py-4 text-base xl:text-lg font-semibold text-slate-700 shadow-sm backdrop-blur-sm transition-all hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:border-slate-600 dark:hover:text-white"
              >
                <Search size={18} className="text-slate-500 dark:text-slate-400" />
                <span>Track Request</span>
              </Link>
            </div>

            {/* Social Proof & Trust Badges */}
            <div className="mt-12 xl:mt-16 pt-8 border-t border-slate-200/70 dark:border-slate-800 grid grid-cols-3 gap-4 sm:gap-6 xl:gap-8">
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 text-amber-500 font-bold text-lg xl:text-2xl">
                  <Star size={20} className="fill-amber-400 text-amber-400 shrink-0" />
                  {reviewStats.loading ? (
                    <span className="inline-block h-6 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  ) : hasReviews ? (
                    <span className="text-slate-900 dark:text-white font-extrabold">
                      {reviewStats.averageRating.toFixed(1)} / 5
                    </span>
                  ) : (
                    <span className="text-slate-900 dark:text-white font-extrabold">
                      Verified
                    </span>
                  )}
                </div>
                <span className="text-xs xl:text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
                  {reviewStats.loading ? (
                    <span className="inline-block h-3.5 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  ) : hasReviews ? (
                    `${reviewStats.totalReviews.toLocaleString()} Verified Review${
                      reviewStats.totalReviews === 1 ? "" : "s"
                    }`
                  ) : (
                    "Customer Reviews"
                  )}
                </span>
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-bold text-lg xl:text-2xl">
                  <ShieldCheck size={22} className="text-blue-600 dark:text-blue-400" />
                  <span className="text-slate-900 dark:text-white font-extrabold">100%</span>
                </div>
                <span className="text-xs xl:text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
                  Verified Experts
                </span>
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold text-lg xl:text-2xl">
                  <Clock size={20} className="text-emerald-600 dark:text-emerald-400" />
                  <span className="text-slate-900 dark:text-white font-extrabold">60 Min</span>
                </div>
                <span className="text-xs xl:text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
                  Avg. Response Time
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right-Side Full-Bleed Hero Visual Carousel (stacks full-width below copy on mobile/tablet) */}
      <div className="relative z-10 mt-8 h-[21rem] w-full sm:mt-10 sm:h-[26rem] md:h-[30rem] lg:mt-0 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[60%] xl:w-[59%] 2xl:w-[58%]">
        <HeroCarousel />
      </div>

      {/* Crisp Horizontal Bottom Divider Line */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-px bg-slate-200/80 dark:bg-slate-800/80" />
    </section>
  );
};

export default HeroSection;
