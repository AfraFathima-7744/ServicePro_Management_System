import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CreditCard,
  Landmark,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import { payInvoice } from "../../services/invoiceService";
import { formatMoney, fullName, normalizeInvoice } from "../../utils/format";

const detectCardBrand = (digits) => {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^6/.test(digits)) return "Discover";
  return "Bank Card";
};

const formatCardNumber = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
};

const formatExpiry = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
};

const PaymentModalContent = ({ inv, onClose, onSuccess }) => {
  const customerName =
    inv.customer && fullName(inv.customer) !== "Not assigned"
      ? fullName(inv.customer)
      : "";

  const [paymentType, setPaymentType] = useState("card");
  const [amount, setAmount] = useState(String(inv.balance || 0));
  const [cardholderName, setCardholderName] = useState(customerName);
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [bankName, setBankName] = useState("");
  const [depositorName, setDepositorName] = useState(customerName);
  const [referenceNo, setReferenceNo] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [submitting, onClose]);

  const digitsOnly = cardNumber.replace(/\D/g, "");
  const cardBrand = detectCardBrand(digitsOnly);

  const validatePaymentForm = () => {
    const payAmount = Number(amount);
    if (!Number.isFinite(payAmount) || payAmount <= 0) {
      return "Please enter a valid payment amount greater than 0.";
    }
    if (payAmount > inv.balance) {
      return `Payment amount cannot exceed the balance due (${formatMoney(inv.balance)}).`;
    }

    if (paymentType === "card") {
      if (cardholderName.trim().length < 2) {
        return "Please enter the cardholder name.";
      }
      if (digitsOnly.length < 13 || digitsOnly.length > 19) {
        return "Please enter a valid 13 to 19 digit card number.";
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
        return "Please enter a valid expiry date in MM/YY format.";
      }

      const [expMonthStr, expYearStr] = expiry.split("/");
      const expMonth = Number(expMonthStr);
      const expYear = 2000 + Number(expYearStr);
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      if (
        expYear < currentYear ||
        (expYear === currentYear && expMonth < currentMonth)
      ) {
        return "This card has expired. Please use a valid card.";
      }

      if (!/^\d{3,4}$/.test(cvv.trim())) {
        return "Please enter a valid 3 or 4 digit CVV security code.";
      }
    } else {
      if (bankName.trim().length < 2) {
        return "Please enter your bank name.";
      }
      if (depositorName.trim().length < 2) {
        return "Please enter the account holder or depositor name.";
      }
      if (referenceNo.trim().length < 4) {
        return "Please enter the bank transfer reference number.";
      }
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validationError = validatePaymentForm();
    if (validationError) {
      setFieldError(validationError);
      return;
    }

    setFieldError("");
    setSubmitting(true);

    try {
      const payAmount = Number(amount);
      const payload =
        paymentType === "card"
          ? {
              method: `${cardBrand} •••• ${digitsOnly.slice(-4)}`,
              cardBrand,
              cardLast4: digitsOnly.slice(-4),
              amount: payAmount,
            }
          : {
              method: `Bank Transfer (${bankName.trim()} • ${depositorName.trim()})`,
              referenceNo: referenceNo.trim(),
              amount: payAmount,
            };

      const data = await payInvoice(inv._id, payload);
      toast.success(
        `Payment of ${formatMoney(payAmount)} completed successfully!`
      );
      if (onSuccess) {
        onSuccess(data.invoice);
      }
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        "Payment processing failed. Please try again.";
      setFieldError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2
                id="payment-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Complete Payment
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {inv.invoiceNo} • {inv.service?.name || "Service Invoice"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300 cursor-pointer"
            aria-label="Close payment window"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Amount Summary Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Balance Due</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {formatMoney(inv.balance)}
              </span>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="payment-amount"
                  className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  Amount to Pay (LKR)
                </label>
                {Number(amount) !== inv.balance && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(inv.balance))}
                    className="text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                  >
                    Pay full balance
                  </button>
                )}
              </div>
              <input
                id="payment-amount"
                type="number"
                min="0.01"
                max={inv.balance}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={submitting}
                required
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold font-mono text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Payment Method Tabs */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setPaymentType("card");
                setFieldError("");
              }}
              disabled={submitting}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                paymentType === "card"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <CreditCard size={15} />
              <span>Debit / Credit Card</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentType("bank_transfer");
                setFieldError("");
              }}
              disabled={submitting}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                paymentType === "bank_transfer"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Landmark size={15} />
              <span>Bank Transfer</span>
            </button>
          </div>

          {/* Card Details Form */}
          {paymentType === "card" ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="cardholder-name"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Cardholder Name
                </label>
                <input
                  id="cardholder-name"
                  type="text"
                  autoComplete="cc-name"
                  placeholder="Name as shown on card"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  disabled={submitting}
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="card-number"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Card Number
                  </label>
                  {digitsOnly.length > 0 && (
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {cardBrand}
                    </span>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <CreditCard
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="card-number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="4000 0000 0000 0000"
                    value={cardNumber}
                    onChange={(e) =>
                      setCardNumber(formatCardNumber(e.target.value))
                    }
                    disabled={submitting}
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 font-mono text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="card-expiry"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Expiry Date
                  </label>
                  <input
                    id="card-expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="MM/YY"
                    maxLength={5}
                    value={expiry}
                    onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                    disabled={submitting}
                    required
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="card-cvv"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    CVV / CVC
                  </label>
                  <input
                    id="card-cvv"
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="•••"
                    maxLength={4}
                    value={cvv}
                    onChange={(e) =>
                      setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    disabled={submitting}
                    required
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="bank-name"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Bank Name
                </label>
                <input
                  id="bank-name"
                  type="text"
                  placeholder="e.g. Commercial Bank, Sampath Bank, BOC"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  disabled={submitting}
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="depositor-name"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Account Holder Name
                </label>
                <input
                  id="depositor-name"
                  type="text"
                  placeholder="Account holder or sender name"
                  value={depositorName}
                  onChange={(e) => setDepositorName(e.target.value)}
                  disabled={submitting}
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="transfer-reference"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Transfer Reference Number
                </label>
                <input
                  id="transfer-reference"
                  type="text"
                  placeholder="e.g. FT2612018842"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  disabled={submitting}
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
                />
              </div>
            </div>
          )}

          {fieldError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {fieldError}
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <Lock
              size={13}
              className="text-emerald-600 dark:text-emerald-400 shrink-0"
            />
            <span>
              Secure payment setup. Full card details and CVV are never stored.
            </span>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <Lock size={14} />
              <span>
                {submitting
                  ? "Processing Payment..."
                  : `Confirm & Pay ${formatMoney(Number(amount || 0))}`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PaymentModal = ({ open, invoice, onClose, onSuccess }) => {
  if (!open || !invoice) return null;
  const inv = normalizeInvoice(invoice);

  return (
    <PaymentModalContent
      key={`${inv._id}-${inv.balance}`}
      inv={inv}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
};

export default PaymentModal;
