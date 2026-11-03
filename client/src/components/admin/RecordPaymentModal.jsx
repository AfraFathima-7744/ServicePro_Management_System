import { useState } from "react";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import Button from "../ui/Button";
import { recordPayment } from "../../services/invoiceAdminService";
import { PAYMENT_METHODS, formatAmount, money, toDateInput } from "../../utils/adminHelpers";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";
const labelClass = "block text-sm font-medium text-slate-700";

const RecordPaymentModal = ({ invoice, onClose, onDone }) => {
  const balance = Number(invoice.balance);
  const [amount, setAmount] = useState(balance.toFixed(2));
  const [method, setMethod] = useState("Cash");
  const [reference, setReference] = useState("");
  const [date, setDate] = useState(toDateInput(new Date()));
  const [step, setStep] = useState("form");
  const [busy, setBusy] = useState(false);

  const needsReference = method !== "Cash";

  const validate = () => {
    const n = Number(amount);
    if (!amount || !Number.isFinite(n) || n <= 0) return "Enter a payment amount greater than zero";
    if (Math.round(n * 100) / 100 !== n) return "The amount can have at most 2 decimal places";
    if (Math.round(n * 100) > Math.round(balance * 100))
      return `The amount cannot exceed the outstanding balance (${formatAmount(balance)})`;
    if (needsReference && reference.trim().length < 3)
      return "Enter the bank or card reference number";
    if (!date || date > toDateInput(new Date())) return "The payment date cannot be in the future";
    return null;
  };

  const review = () => {
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }
    setStep("confirm");
  };

  const submit = async () => {
    const isToday = date === toDateInput(new Date());
    const paidAt = isToday ? new Date() : new Date(`${date}T12:00:00`);

    setBusy(true);
    try {
      await recordPayment(invoice._id, {
        amount: Number(amount),
        method,
        referenceNo: reference.trim(),
        date: paidAt.toISOString(),
      });
      toast.success("Payment recorded");
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not record payment");
      setStep("form");
    } finally {
      setBusy(false);
    }
  };

  const remaining = balance - Number(amount || 0);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Record payment</h2>
            <p className="mt-1 text-sm text-slate-500">
              {invoice.invoiceNo} · outstanding {money(balance)}
            </p>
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

        {step === "form" ? (
          <div className="mt-5 space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <label className={labelClass}>Amount received</label>
                <button
                  type="button"
                  onClick={() => setAmount(balance.toFixed(2))}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Pay full balance
                </button>
              </div>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass}
              />
              {Number(amount) > 0 && remaining > 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  {money(remaining)} will remain after this payment.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className={inputClass}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Payment date</label>
                <input
                  type="date"
                  max={toDateInput(new Date())}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {needsReference && (
              <div>
                <label className={labelClass}>
                  {method === "Bank Transfer" ? "Bank reference number" : "Card reference number"}
                </label>
                <input
                  value={reference}
                  maxLength={60}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. TXN-48213"
                  className={inputClass}
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-1">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={review}>Review payment</Button>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="text-slate-500">You are recording</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{money(Number(amount))}</p>
              <p className="mt-2 text-slate-600">
                {method}
                {needsReference ? ` (${reference.trim()})` : ""} on {date}
              </p>
              <p className="mt-1 text-slate-600">
                {remaining > 0
                  ? `${money(remaining)} will still be due.`
                  : "This will mark the invoice as fully paid."}
              </p>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Recorded payments cannot be edited or deleted, so please check the details.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setStep("form")}>
                Back
              </Button>
              <Button
                disabled={busy}
                onClick={submit}
                className="disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Recording..." : "Confirm payment"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecordPaymentModal;