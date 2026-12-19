import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Pencil, Send, X } from "lucide-react";
import Button from "../ui/Button";
import ConfirmModal from "../common/ConfirmModal";
import QuoteStatusBadge from "./QuoteStatusBadge";
import { sendQuotation } from "../../services/adminQuotationService";
import {
  calcTotals,
  customerName,
  formatAmount,
  formatDate,
  money,
  requestLabel,
} from "../../utils/adminHelpers";

const Section = ({ title, children }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
    <div className="mt-2">{children}</div>
  </div>
);

const QuotationDetailDrawer = ({ quotation, request, onClose, onChanged }) => {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !confirmOpen && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, confirmOpen]);

  const totals = calcTotals(quotation);
  const isDraft = quotation.status === "Draft";
  const overdue =
    (isDraft || quotation.status === "Sent") && new Date(quotation.validUntil) < new Date();

  const handleSend = async () => {
    setBusy(true);
    try {
      await sendQuotation(quotation._id);
      toast.success("Quotation sent to customer");
      setConfirmOpen(false);
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not send quotation");
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const footerNote = {
    Sent: "Waiting for the customer's response.",
    Accepted: "The customer accepted this quotation.",
    Rejected: "The customer rejected this quotation.",
    Expired: "This quotation expired before the customer responded.",
  }[quotation.status];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quotation
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">{quotation.quoteId}</h2>
            <div className="mt-2">
              <QuoteStatusBadge status={quotation.status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {overdue && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              The validity date has passed.{" "}
              {isDraft
                ? "Choose a new date before sending."
                : "It will be marked Expired automatically."}
            </div>
          )}

          <Section title="For">
            <div className="text-sm">
              <p className="font-semibold text-slate-900">{customerName(request)}</p>
              <p className="mt-0.5 text-slate-500">
                {request ? `${requestLabel(request)} · ${request.service?.name || "Deleted service"}` : "Request no longer exists"}
              </p>
            </div>
          </Section>

          <Section title="Items">
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2 text-left">Item</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quotation.items.map((item, i) => (
                    <tr key={`${item.description}-${i}`}>
                      <td className="px-3 py-2">
                        <p className="text-slate-800">{item.description}</p>
                        <p className="text-xs text-slate-400">{item.type}</p>
                      </td>
                      <td className="px-3 py-2 text-right text-slate-600">{item.qty}</td>
                      <td className="px-3 py-2 text-right text-slate-600">
                        {formatAmount(item.unitPrice)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-slate-800">
                        {formatAmount(item.qty * item.unitPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd>{money(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Discount ({quotation.discountPercent}%)</dt>
                <dd>- {money(totals.discountAmount)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Tax ({quotation.taxPercent}%)</dt>
                <dd>{money(totals.taxAmount)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <dt>Total</dt>
                <dd>{money(totals.total)}</dd>
              </div>
            </dl>
          </Section>

          <Section title="Valid until">
            <p className={`text-sm ${overdue ? "font-semibold text-red-600" : "text-slate-700"}`}>
              {formatDate(quotation.validUntil)}
            </p>
          </Section>

          {quotation.terms && (
            <Section title="Terms">
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {quotation.terms}
              </p>
            </Section>
          )}

          <p className="text-xs text-slate-400">Created on {formatDate(quotation.createdAt)}</p>
        </div>

        <div className="border-t border-slate-100 p-5">
          {isDraft ? (
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 gap-2"
                onClick={() => navigate(`/admin/quotations/${quotation._id}/edit`)}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
              <Button className="flex-1 gap-2" onClick={() => setConfirmOpen(true)}>
                <Send className="h-4 w-4" />
                Send to customer
              </Button>
            </div>
          ) : (
            <p className="text-sm text-slate-500">{footerNote}</p>
          )}
        </div>
      </div>

      <div onClick={(e) => e.stopPropagation()}>
        <ConfirmModal
          open={confirmOpen}
          title="Send quotation to customer?"
          message={`${quotation.quoteId} will be sent to ${customerName(request)}. After sending, it can no longer be edited.`}
          confirmText={busy ? "Sending..." : "Send quotation"}
          onConfirm={handleSend}
          onCancel={() => setConfirmOpen(false)}
        />
      </div>
    </div>
  );
};

export default QuotationDetailDrawer;