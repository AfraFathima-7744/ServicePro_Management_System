import { Link } from "react-router-dom";
import QuotationStatusBadge from "./QuotationStatusBadge";
import QuotationItemsTable from "./QuotationItemsTable";
import { isQuotationExpired } from "../../utils/quotationStatus";
import { formatDate, formatMoney } from "../../utils/format";

const QuotationBreakdownCard = ({
  quotation,
  showReference = false,
  onAccept,
  onReject,
}) => {
  if (!quotation) return null;

  const normalizedStatus = String(quotation.status || "").trim().toLowerCase();
  const expired = isQuotationExpired(quotation.validUntil);
  const canRespond = normalizedStatus === "pending" && !expired;
  const hasItems = Array.isArray(quotation.items) && quotation.items.length > 0;

  const itemsSubtotal = hasItems
    ? quotation.items.reduce(
        (sum, item) => sum + Number(item.qty || 1) * Number(item.unitPrice || 0),
        0
      )
    : 0;
  const discountPercent = Number(quotation.discountPercent || 0);
  const taxPercent = Number(quotation.taxPercent || 0);
  const discountAmount = (itemsSubtotal * discountPercent) / 100;
  const afterDiscount = Math.max(0, itemsSubtotal - discountAmount);
  const computedTax = (afterDiscount * taxPercent) / 100;
  const resolvedAmount =
    Number(quotation.amount || 0) > 0
      ? Number(quotation.amount)
      : Math.round((afterDiscount + computedTax) * 100) / 100;
  const taxAmount =
    taxPercent > 0
      ? Number(quotation.amount || 0) > 0
        ? Math.max(0, resolvedAmount - afterDiscount)
        : computedTax
      : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {quotation.service?.name || "Service Quotation"}
        </h2>
        {showReference && (
          <span className="font-mono text-xs text-slate-400 dark:text-slate-500">
            {quotation.quoteId || quotation._id}
          </span>
        )}
      </div>

      <QuotationItemsTable
        items={hasItems ? quotation.items : []}
        discountPercent={discountPercent}
        taxPercent={taxPercent}
        discountAmount={discountAmount}
        taxAmount={taxAmount}
        fallbackDescription={quotation.service?.name || "Service Item"}
      />

      {/* Description fallback when no itemized rows exist */}
      {!hasItems && quotation.description && (
        <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {quotation.description}
        </p>
      )}

      {/* Terms */}
      {quotation.terms && (
        <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          <span className="font-semibold text-slate-600 dark:text-slate-300">
            Terms:{" "}
          </span>
          {quotation.terms}
        </div>
      )}

      <p className="mt-6 text-3xl font-extrabold text-slate-900 dark:text-white">
        {formatMoney(resolvedAmount)}
      </p>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        {expired && quotation.status === "pending"
          ? `Expired on ${formatDate(quotation.validUntil)}`
          : `Valid until ${formatDate(quotation.validUntil)}`}
      </p>

      <div className="mt-4">
        <QuotationStatusBadge
          status={quotation.status}
          validUntil={quotation.validUntil}
        />
      </div>

      {normalizedStatus === "rejected" && quotation.rejectionReason && (
        <p className="mt-3 text-xs text-rose-600 dark:text-rose-400">
          Reason: {quotation.rejectionReason}
        </p>
      )}

      {canRespond && (
        onAccept || onReject ? (
          <div className="mt-6 flex flex-wrap gap-3">
            {onAccept && (
              <button
                type="button"
                onClick={onAccept}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 active:scale-95 transition cursor-pointer"
              >
                Accept Quotation
              </button>
            )}
            {onReject && (
              <button
                type="button"
                onClick={onReject}
                className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-red-600/25 hover:bg-red-700 active:scale-95 transition cursor-pointer"
              >
                Reject Quotation
              </button>
            )}
          </div>
        ) : (
          <Link
            to={`/customer/quotations/${quotation._id}`}
            className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 shadow-md shadow-blue-600/25 transition"
          >
            Respond to Quotation
          </Link>
        )
      )}

      {normalizedStatus === "accepted" && (
        <Link
          to="/customer/bookings"
          className="mt-6 inline-flex rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/25 transition"
        >
          View My Booking
        </Link>
      )}
    </div>
  );
};

export default QuotationBreakdownCard;

