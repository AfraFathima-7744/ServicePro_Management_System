import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import BookingStatusBadge from "../../components/customer/BookingStatusBadge";
import BookingStatusTimeline from "../../components/customer/BookingStatusTimeline";
import QuotationItemsTable from "../../components/customer/QuotationItemsTable";
import { getBookingById, signOffBooking } from "../../services/bookingService";
import { normalizeBookingStatus } from "../../utils/bookingStatus";
import { formatDate, formatMoney, getUploadUrl } from "../../utils/format";
import {
  Star,
  CalendarDays,
  Clock,
  MapPin,
  User,
  FileText,
  ReceiptText,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Phone,
  Mail,
  Briefcase,
  Award,
  BadgeCheck,
  X,
} from "lucide-react";

const resolveBookingPricing = (booking) => {
  if (!booking) {
    return {
      confirmedAmount: null,
      items: [],
      discountPercent: 0,
      discountAmount: 0,
      taxPercent: 0,
      taxAmount: 0,
    };
  }

  const quote = booking.quotation || null;
  const items = Array.isArray(quote?.items) ? quote.items : [];
  const hasItems = items.length > 0;
  const subtotal = hasItems
    ? items.reduce(
        (sum, item) => sum + Number(item.qty || 1) * Number(item.unitPrice || 0),
        0
      )
    : 0;
  const discountPercent = Number(quote?.discountPercent || 0);
  const taxPercent = Number(quote?.taxPercent || 0);
  const discountAmount = (subtotal * discountPercent) / 100;
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = (afterDiscount * taxPercent) / 100;

  let confirmedAmount = null;
  if (
    booking.confirmedAmount !== undefined &&
    booking.confirmedAmount !== null &&
    Number.isFinite(Number(booking.confirmedAmount))
  ) {
    confirmedAmount = Number(booking.confirmedAmount);
  } else if (
    booking.invoice &&
    Number.isFinite(Number(booking.invoice.total ?? booking.invoice.totalAmount))
  ) {
    confirmedAmount = Number(
      booking.invoice.total ?? booking.invoice.totalAmount
    );
  } else if (
    quote?.amount !== undefined &&
    quote?.amount !== null &&
    Number(quote.amount) > 0
  ) {
    confirmedAmount = Number(quote.amount);
  } else if (hasItems) {
    confirmedAmount = Math.round((afterDiscount + taxAmount) * 100) / 100;
  } else if (quote?.amount === 0) {
    confirmedAmount = 0;
  } else if (
    booking.service?.price !== undefined &&
    booking.service?.price !== null &&
    Number.isFinite(Number(booking.service.price))
  ) {
    confirmedAmount = Number(booking.service.price);
  }

  return {
    confirmedAmount,
    items,
    discountPercent,
    discountAmount,
    taxPercent,
    taxAmount,
  };
};

const BookingDetails = () => {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signOffSubmitting, setSignOffSubmitting] = useState(false);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [issueNote, setIssueNote] = useState("");
  const [failedPhotoUrl, setFailedPhotoUrl] = useState("");
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  const fetchBooking = useCallback(async () => {
    if (!bookingId) return;
    try {
      setLoading(true);
      setError("");
      const data = await getBookingById(bookingId);
      setBooking(data.booking);
    } catch (err) {
      setError(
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

  useEffect(() => {
    if (!showPhotoModal) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowPhotoModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPhotoModal]);

  const handleConfirmWork = async () => {
    if (!booking || signOffSubmitting) return;
    try {
      setSignOffSubmitting(true);
      const data = await signOffBooking(booking._id, {
        signoff: "Signed Off",
      });
      setBooking(data.booking);
      setShowIssueForm(false);
      toast.success("Work confirmed and signed off successfully.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to sign off service.");
    } finally {
      setSignOffSubmitting(false);
    }
  };

  const handleReportIssue = async (event) => {
    event.preventDefault();
    if (!booking || signOffSubmitting) return;

    const trimmedNote = issueNote.trim();
    if (!trimmedNote) {
      toast.error("Please enter a description of the issue.");
      return;
    }

    try {
      setSignOffSubmitting(true);
      const data = await signOffBooking(booking._id, {
        signoff: "Issue Flagged",
        signoffNote: trimmedNote,
      });
      setBooking(data.booking);
      setShowIssueForm(false);
      setIssueNote("");
      toast.success("Issue reported and recorded on this booking.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to report issue.");
    } finally {
      setSignOffSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 font-sans">
        <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-pulse" />
        <div className="h-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 font-sans">
        <Link
          to="/customer/bookings"
          className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline inline-block"
        >
          ← Back to Bookings
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <span>{error || "Booking not found."}</span>
          <button
            type="button"
            onClick={fetchBooking}
            className="self-start sm:self-auto rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const isCompleted = normalizeBookingStatus(booking.status) === "completed";
  const hasSignedOff = Boolean(
    booking.customerSignedOff ||
      booking.signoff === "Signed Off" ||
      booking.signoff === "Issue Flagged"
  );
  const isIssueFlagged = booking.signoff === "Issue Flagged";
  const pricing = resolveBookingPricing(booking);

  return (
    <div className="mx-auto max-w-4xl space-y-6 font-sans">
      {/* Back */}
      <Link
        to="/customer/bookings"
        className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline inline-block"
      >
        ← Back to Bookings
      </Link>

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Booking Details
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 font-mono">
            {booking.bookingId || booking._id}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <BookingStatusBadge status={booking.status} />
        </div>
      </div>

      {/* Customer Sign-Off Section (PRD §05) — Shown on Completed Bookings */}
      {isCompleted && (
        <div
          className={`rounded-2xl border p-6 shadow-sm ${
            hasSignedOff
              ? isIssueFlagged
                ? "border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/25"
                : "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/25"
              : "border-blue-200 bg-blue-50/60 dark:border-blue-900/50 dark:bg-blue-950/25"
          }`}
        >
          {!hasSignedOff ? (
            <div>
              <div className="flex items-start justify-between gap-4 flex-col sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      size={18}
                      className="text-blue-600 dark:text-blue-400"
                    />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Customer Completion Sign-Off
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Please confirm that the service work was completed
                    satisfactorily, or report an issue if anything needs
                    follow-up. Sign-off can be submitted once.
                  </p>
                </div>

                {!showIssueForm && (
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleConfirmWork}
                      disabled={signOffSubmitting}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer active:scale-95"
                    >
                      <CheckCircle2 size={15} />
                      <span>
                        {signOffSubmitting ? "Saving..." : "Confirm Work"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowIssueForm(true)}
                      disabled={signOffSubmitting}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-xs font-bold text-red-700 shadow-xs transition hover:bg-red-50 disabled:opacity-50 dark:border-red-800/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40 cursor-pointer active:scale-95"
                    >
                      <AlertTriangle size={15} />
                      <span>Report an Issue</span>
                    </button>
                  </div>
                )}
              </div>

              {showIssueForm && (
                <form
                  onSubmit={handleReportIssue}
                  className="mt-4 space-y-3 border-t border-blue-200/70 pt-4 dark:border-blue-900/40"
                >
                  <label
                    htmlFor="signoff-issue-note"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                  >
                    Describe the Issue
                  </label>
                  <textarea
                    id="signoff-issue-note"
                    value={issueNote}
                    onChange={(e) => setIssueNote(e.target.value)}
                    rows={3}
                    maxLength={2000}
                    required
                    placeholder="Please explain what was incomplete or requires attention..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={signOffSubmitting}
                      className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      <AlertTriangle size={14} />
                      <span>
                        {signOffSubmitting
                          ? "Submitting..."
                          : "Submit Issue Report"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowIssueForm(false);
                        setIssueNote("");
                      }}
                      disabled={signOffSubmitting}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : isIssueFlagged ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    size={18}
                    className="text-red-600 dark:text-red-400"
                  />
                  <h3 className="text-base font-bold text-red-900 dark:text-red-300">
                    Issue Flagged
                  </h3>
                </div>
                {booking.customerSignedOffAt && (
                  <span className="text-xs font-mono text-red-700 dark:text-red-400">
                    Submitted on {formatDate(booking.customerSignedOffAt)}
                  </span>
                )}
              </div>
              {booking.signoffNote && (
                <p className="mt-2 rounded-xl bg-white/80 p-3 text-sm text-slate-800 border border-red-200/70 dark:bg-slate-900/70 dark:text-slate-200 dark:border-red-900/40">
                  {booking.signoffNote}
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  size={18}
                  className="text-emerald-600 dark:text-emerald-400"
                />
                <h3 className="text-base font-bold text-emerald-900 dark:text-emerald-300">
                  Work Confirmed — Signed Off
                </h3>
              </div>
              {booking.customerSignedOffAt && (
                <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                  Signed off on {formatDate(booking.customerSignedOffAt)}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Completed Service Review Callout */}
      {isCompleted && !booking.hasExistingReview && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 shadow-sm dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Star size={18} className="fill-amber-400 text-amber-400" />
                <h3 className="text-base font-bold text-amber-900 dark:text-amber-300">
                  Service Completed — Share Your Feedback
                </h3>
              </div>
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                How did our technician perform? Leave a verified rating and
                review to be displayed on our homepage.
              </p>
            </div>
            <Link
              to={`/customer/bookings/${booking._id}/review`}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-amber-500/25 transition hover:bg-amber-600 shrink-0"
            >
              <Star size={14} className="fill-white" />
              <span>Leave a Review</span>
            </Link>
          </div>
        </div>
      )}

      {isCompleted && booking.hasExistingReview && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {booking.hasBookingReview
                    ? "Review Submitted for This Service"
                    : "Service Already Reviewed"}
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {booking.hasBookingReview
                  ? "Thank you for sharing your feedback. You can view or manage your review in My Reviews."
                  : `You have already submitted a review for ${
                      booking.service?.name || "this service"
                    }. Only one review per service is allowed.`}
              </p>
            </div>
            <Link
              to="/customer/reviews"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 shrink-0"
            >
              <Star size={14} className="text-amber-500" />
              <span>View My Reviews</span>
            </Link>
          </div>
        </div>
      )}

      {/* Booking Progress */}
      <div>
        <BookingStatusTimeline currentStatus={booking.status} />
      </div>

      {/* Service Information */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Service Information
          </h2>

          {booking.invoice?._id && (
            <Link
              to={`/customer/invoices/${booking.invoice._id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <ReceiptText size={14} />
              <span>
                View Invoice
                {booking.invoice.invoiceNo
                  ? ` (${booking.invoice.invoiceNo})`
                  : ""}
              </span>
            </Link>
          )}
        </div>

        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Service
            </p>

            <p className="mt-1 font-bold text-slate-800 dark:text-slate-200">
              {booking.service?.name || "Service Appointment"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Quotation Reference
            </p>

            <p className="mt-1 font-mono font-bold text-slate-800 dark:text-slate-200">
              {booking.quotation?.quoteId || booking.quotation?._id || "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Final Confirmed Amount
            </p>

            <p className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400 font-heading">
              {pricing.confirmedAmount !== null
                ? formatMoney(pricing.confirmedAmount)
                : "N/A"}
            </p>
          </div>
        </div>

        <QuotationItemsTable
          items={pricing.items}
          discountPercent={pricing.discountPercent}
          taxPercent={pricing.taxPercent}
          discountAmount={pricing.discountAmount}
          taxAmount={pricing.taxAmount}
          fallbackDescription={booking.service?.name || "Service Item"}
        />
      </div>

      {/* Schedule */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <CalendarDays size={18} className="text-blue-600 dark:text-blue-400" />
          <span>Schedule</span>
        </h2>

        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Date
            </p>

            <p className="mt-1 font-bold text-slate-800 dark:text-slate-200">
              {booking.preferredDate ? formatDate(booking.preferredDate) : "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Time
            </p>

            <p className="mt-1 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Clock size={14} className="text-slate-400" />
              <span>{booking.preferredTime}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Address */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <MapPin size={18} className="text-emerald-600 dark:text-emerald-400" />
          <span>Service Location</span>
        </h2>

        <p className="mt-3 text-slate-700 dark:text-slate-300">
          {booking.address}
        </p>
      </div>

      {/* Employee */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <User size={18} className="text-indigo-600 dark:text-indigo-400" />
            <span>Assigned Technician</span>
          </h2>

          {booking.employee && (
            <div className="flex flex-wrap items-center gap-2">
              {booking.employee.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border dark:border-emerald-800/40">
                  <BadgeCheck size={13} />
                  <span>Verified Pro</span>
                </span>
              )}
              {booking.employee.employeeId && (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {booking.employee.employeeId}
                </span>
              )}
            </div>
          )}
        </div>

        {booking.employee ? (() => {
          const emp = booking.employee;
          const techName =
            `${emp.firstName || ""} ${emp.lastName || ""}`.trim() ||
            "Assigned Technician";
          const initials = `${emp.firstName?.[0] || ""}${emp.lastName?.[0] || ""}`.toUpperCase() || "T";
          const photoSrc = emp.photoUrl ? getUploadUrl(emp.photoUrl) : "";
          const showRealPhoto = Boolean(photoSrc && failedPhotoUrl !== photoSrc);
          const skills = Array.isArray(emp.skills) ? emp.skills : [];

          return (
            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
              {/* Technician Avatar / Photo */}
              <div className="shrink-0">
                {showRealPhoto ? (
                  <button
                    type="button"
                    onClick={() => setShowPhotoModal(true)}
                    className="group relative h-24 w-24 overflow-hidden rounded-2xl border-2 border-indigo-100 bg-slate-100 shadow-sm transition hover:border-indigo-400 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 cursor-pointer"
                    title="Click to enlarge technician photo"
                  >
                    <img
                      src={photoSrc}
                      alt={techName}
                      onError={() => setFailedPhotoUrl(photoSrc)}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-500 text-2xl font-extrabold text-white shadow-sm">
                    {initials}
                  </div>
                )}
              </div>

              {/* Technician Core Info */}
              <div className="flex-1 space-y-4">
                <div>
                  <h3 className="text-lg font-extrabold capitalize text-slate-900 dark:text-white">
                    {techName}
                  </h3>

                  {/* Rating, Completed Jobs, Experience */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {emp.averageRating !== null && emp.reviewCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                        <Star size={13} className="fill-amber-400 text-amber-400" />
                        <span>
                          {emp.averageRating} ({emp.reviewCount}{" "}
                          {emp.reviewCount === 1 ? "review" : "reviews"})
                        </span>
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Briefcase size={13} className="text-indigo-500 dark:text-indigo-400" />
                      <span>
                        {emp.completedJobsCount || 0} Completed{" "}
                        {emp.completedJobsCount === 1 ? "Job" : "Jobs"}
                      </span>
                    </span>

                    {emp.memberSince && (
                      <span className="inline-flex items-center gap-1.5">
                        <Award size={13} className="text-emerald-500 dark:text-emerald-400" />
                        <span>Member since {formatDate(emp.memberSince)}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Contact Info */}
                {(emp.phone || emp.email) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {emp.phone && (
                      <a
                        href={`tel:${emp.phone}`}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:border-indigo-700/60"
                      >
                        <Phone size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span className="font-mono truncate">{emp.phone}</span>
                      </a>
                    )}

                    {emp.email && (
                      <a
                        href={`mailto:${emp.email}`}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:border-indigo-700/60"
                      >
                        <Mail size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span className="truncate">{emp.email}</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Specialties / Skills */}
                {skills.length > 0 && (
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Skills & Expertise
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 border border-indigo-200/60 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/40"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })() : (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            An employee has not been assigned yet.
          </p>
        )}
      </div>

      {/* Technician Photo Preview Modal */}
      {showPhotoModal && booking.employee?.photoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Technician photo preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setShowPhotoModal(false)}
        >
          <div
            className="relative max-w-md w-full overflow-hidden rounded-2xl bg-white p-3 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowPhotoModal(false)}
              className="absolute right-4 top-4 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 cursor-pointer"
              aria-label="Close photo preview"
            >
              <X size={16} />
            </button>
            <img
              src={getUploadUrl(booking.employee.photoUrl)}
              alt={`${booking.employee.firstName || ""} ${booking.employee.lastName || ""}`.trim()}
              className="max-h-[75vh] w-full rounded-xl object-contain bg-slate-100 dark:bg-slate-800"
            />
            <p className="mt-2.5 text-center text-sm font-bold capitalize text-slate-900 dark:text-white">
              {`${booking.employee.firstName || ""} ${booking.employee.lastName || ""}`.trim()}
            </p>
          </div>
        </div>
      )}

      {/* Notes */}
      {booking.notes && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText size={18} className="text-slate-500" />
            <span>Notes</span>
          </h2>

          <p className="mt-3 text-slate-700 dark:text-slate-300">
            {booking.notes}
          </p>
        </div>
      )}
    </div>
  );
};

export default BookingDetails;
