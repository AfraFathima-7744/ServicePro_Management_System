import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Printer, Wallet, X } from "lucide-react";
import Button from "../ui/Button";
import InvoiceStatusBadge from "./InvoiceStatusBadge";
import RecordPaymentModal from "./RecordPaymentModal";
import { getInvoice } from "../../services/invoiceAdminService";
import { printInvoice } from "../../utils/invoicePrint";
import {
  customerName,
  formatAmount,
  formatDate,
  invoiceRequest,
  isOverdue,
  money,
} from "../../utils/adminHelpers";

const Section = ({ title, children }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
    <div className="mt-2">{children}</div>
  </div>
);

const InvoiceDetailDrawer = ({ invoiceId, onClose, onChanged }) => {
  const [invoice, setInvoice] = useState(null);
  const [payOpen, setPayOpen] = useState(false);

  const fetchInvoice = useCallback(async () => {
    try {
      const res = await getInvoice(invoiceId);
      setInvoice(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load invoice");
      onClose();
    }
  }, [invoiceId, onClose]);

  useEffect(() => {
    fetchInvoice();
  }, [fetchInvoice]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !payOpen && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, payOpen]);

  const handlePrint = () => {
    if (!printInvoice(invoice)) toast.error("Allow pop-ups for this site to print the invoice");
  };

  const request = invoice ? invoiceRequest(invoice) : null;
  const overdue = invoice ? isOverdue(invoice) : false;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {!invoice ? (
          <div className="space-y-4 p-5">
            <div className="h-8 w-40 animate-pulse rounded bg-slate-100" />
            <div className="h-40 animate-pulse rounded bg-slate-100" />
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between border-b border-slate-100 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Invoice
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900">{invoice.invoiceNo}</h2>
                <div className="mt-2">
                  <InvoiceStatusBadge invoice={invoice} />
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
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  This invoice was due on {formatDate(invoice.dueDate)} and still has{" "}
                  {money(invoice.balance)} outstanding.
                </div>
              )}

              <Section title="Billed to">
                <div className="text-sm">
                  <p className="font-semibold text-slate-900">{customerName(request)}</p>
                  <p className="mt-0.5 text-slate-500">{request?.customer?.email}</p>
                  <p className="mt-0.5 text-slate-500">
                    {request?.service?.name || "Deleted service"} · {invoice.booking?.bookingId}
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
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoice.items.map((item, i) => (
                        <tr key={`${item.description}-${i}`}>
                          <td className="px-3 py-2 text-slate-800">{item.description}</td>
                          <td className="px-3 py-2 text-right text-slate-600">{item.qty}</td>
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
                    <dd>{money(invoice.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <dt>Discount</dt>
                    <dd>- {money(invoice.discount)}</dd>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <dt>Tax</dt>
                    <dd>{money(invoice.tax)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                    <dt>Total</dt>
                    <dd>{money(invoice.total)}</dd>
                  </div>
                  <div className="flex justify-between text-green-700">
                    <dt>Paid</dt>
                    <dd>{money(invoice.amountPaid)}</dd>
                  </div>
                  <div
                    className={`flex justify-between text-base font-bold ${
                      invoice.balance > 0 ? "text-red-600" : "text-green-700"
                    }`}
                  >
                    <dt>Balance due</dt>
                    <dd>{money(invoice.balance)}</dd>
                  </div>
                </dl>
              </Section>

              <Section title="Dates">
                <p className="text-sm text-slate-600">
                  Issued {formatDate(invoice.createdAt)} · Due{" "}
                  <span className={overdue ? "font-semibold text-red-600" : ""}>
                    {formatDate(invoice.dueDate)}
                  </span>
                </p>
              </Section>

              <Section title={`Payments (${invoice.payments.length})`}>
                {invoice.payments.length === 0 ? (
                  <p className="text-sm text-slate-400">No payments recorded yet.</p>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-slate-200">
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-slate-100">
                        {invoice.payments.map((p) => (
                          <tr key={p._id}>
                            <td className="px-3 py-2">
                              <p className="font-medium text-slate-800">{p.paymentNo}</p>
                              <p className="text-xs text-slate-400">
                                {formatDate(p.date)} · by{" "}
                                {p.recordedBy
                                  ? `${p.recordedBy.firstName} ${p.recordedBy.lastName}`
                                  : "—"}
                              </p>
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              <p>{p.method}</p>
                              {p.referenceNo && (
                                <p className="text-xs text-slate-400">{p.referenceNo}</p>
                              )}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-800">
                              {formatAmount(p.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Section>
            </div>

            <div className="flex gap-3 border-t border-slate-100 p-5">
              <Button variant="outline" className="gap-2" onClick={handlePrint}>
                <Printer className="h-4 w-4" />
                Print
              </Button>
              {invoice.balance > 0 ? (
                <Button className="flex-1 gap-2" onClick={() => setPayOpen(true)}>
                  <Wallet className="h-4 w-4" />
                  Record payment
                </Button>
              ) : (
                <p className="flex flex-1 items-center justify-end text-sm font-medium text-green-700">
                  Fully paid
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {payOpen && invoice && (
        <div onClick={(e) => e.stopPropagation()}>
          <RecordPaymentModal
            invoice={invoice}
            onClose={() => setPayOpen(false)}
            onDone={() => {
              setPayOpen(false);
              fetchInvoice();
              onChanged();
            }}
          />
        </div>
      )}
    </div>
  );
};

export default InvoiceDetailDrawer;