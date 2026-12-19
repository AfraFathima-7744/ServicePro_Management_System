import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Button from "../../components/ui/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import GradientCard from "../../components/admin/GradientCard";
import { getRequests } from "../../services/requestReviewService";
import { getServicesAdmin } from "../../services/catalogService";
import {
  createQuotation,
  getQuotations,
  sendQuotation,
  updateQuotation,
} from "../../services/adminQuotationService";
import {
  addDays,
  calcTotals,
  customerName,
  formatAmount,
  formatDate,
  money,
  requestLabel,
  toDateInput,
} from "../../utils/adminHelpers";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-slate-100 disabled:text-slate-400";
const labelClass = "block text-sm font-medium text-slate-700";

const ACTIVE = ["Draft", "Sent", "Accepted"];
const READY = ["under_review", "quotation_sent"];
const DEFAULT_TERMS =
  "Payment is due within 14 days of service completion.\nThis quotation is valid until the expiry date shown above.";

let itemKey = 0;
const makeItem = (item = {}) => ({
  key: `item-${++itemKey}`,
  type: "Service",
  description: "",
  qty: "1",
  unitPrice: "",
  ...item,
});

const formFromRequest = (request) => ({
  items: [
    makeItem({
      description: request.service?.name || "",
      unitPrice: String(request.service?.basePrice ?? ""),
    }),
  ],
  discountPercent: "0",
  taxPercent: "0",
  validUntil: toDateInput(addDays(14)),
  terms: DEFAULT_TERMS,
});

const formFromQuote = (quote) => ({
  items: quote.items.map((i) =>
    makeItem({
      type: i.type,
      description: i.description,
      qty: String(i.qty),
      unitPrice: String(i.unitPrice),
    })
  ),
  discountPercent: String(quote.discountPercent ?? 0),
  taxPercent: String(quote.taxPercent ?? 0),
  validUntil: toDateInput(quote.validUntil),
  terms: quote.terms || "",
});

const QuotationBuilder = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [searchParams] = useSearchParams();
  const requestParam = searchParams.get("request");
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState([]);
  const [services, setServices] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [form, setForm] = useState(null);
  const [blocked, setBlocked] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [rRes, sRes, qRes] = await Promise.all([
          getRequests(),
          getServicesAdmin(),
          getQuotations(),
        ]);
        if (cancelled) return;

        const reqs = rRes.data.data;
        const qs = qRes.data.data;
        setRequests(reqs);
        setServices(sRes.data.data);
        setQuotes(qs);

        if (isEdit) {
          const quote = qs.find((q) => q._id === id);
          if (!quote) {
            toast.error("Quotation not found");
            navigate("/admin/quotations", { replace: true });
            return;
          }
          if (quote.status !== "Draft") {
            toast.error("Only draft quotations can be edited");
            navigate("/admin/quotations", { replace: true });
            return;
          }
          if (!reqs.some((r) => r._id === quote.request)) {
            setBlocked("The service request for this quotation no longer exists.");
            return;
          }
          setSelectedRequestId(quote.request);
          setForm(formFromQuote(quote));
        } else if (requestParam) {
          const r = reqs.find((x) => x._id === requestParam);
          const active = qs.find(
            (q) => q.request === requestParam && ACTIVE.includes(q.status)
          );
          if (!r) {
            setBlocked("This request could not be found.");
          } else if (active?.status === "Draft") {
            toast("A draft already exists for this request, so it was opened for editing.");
            navigate(`/admin/quotations/${active._id}/edit`, { replace: true });
            return;
          } else if (active) {
            setBlocked(
              `This request already has a ${active.status.toLowerCase()} quotation (${active.quoteId}).`
            );
          } else if (!READY.includes(r.status)) {
            setBlocked("This request is not ready for a quotation. Start its review first.");
          } else {
            setSelectedRequestId(r._id);
            setForm(formFromRequest(r));
          }
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, isEdit, requestParam, navigate]);

  const request = requests.find((r) => r._id === selectedRequestId) || null;

  const eligible = useMemo(() => {
    const activeIds = new Set(quotes.filter((q) => ACTIVE.includes(q.status)).map((q) => q.request));
    return requests.filter((r) => READY.includes(r.status) && !activeIds.has(r._id));
  }, [requests, quotes]);

  const catalogService = services.find((s) => s._id === request?.service?._id);
  const maxDiscount = catalogService?.discountable
    ? Number(catalogService.maxDiscountPercent) || 0
    : 0;

  const totals = useMemo(() => calcTotals(form || {}), [form]);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const updateItem = (key, patch) =>
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.key === key ? { ...i, ...patch } : i)),
    }));
  const addItem = () =>
    setForm((prev) => ({ ...prev, items: [...prev.items, makeItem({ type: "Add-on" })] }));
  const removeItem = (key) =>
    setForm((prev) => ({ ...prev, items: prev.items.filter((i) => i.key !== key) }));

  const pickRequest = (value) => {
    const r = requests.find((x) => x._id === value);
    if (!r) return;
    setSelectedRequestId(r._id);
    setForm(formFromRequest(r));
  };

  const changeRequest = () => {
    setSelectedRequestId("");
    setForm(null);
  };

  const validate = () => {
    const { items, discountPercent, taxPercent, validUntil } = form;
    if (items.length === 0) return "Add at least one item";

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.description.trim()) return `Item ${i + 1} needs a description`;
      const qty = Number(it.qty);
      if (!Number.isInteger(qty) || qty < 1)
        return `Item ${i + 1}: quantity must be a whole number of at least 1`;
      if (it.unitPrice === "" || !Number.isFinite(Number(it.unitPrice)) || Number(it.unitPrice) < 0)
        return `Item ${i + 1}: enter a valid unit price`;
    }
    if (!items.some((i) => i.type === "Service")) return "Include at least one Service item";

    const discount = Number(discountPercent);
    if (!Number.isFinite(discount) || discount < 0 || discount > 100)
      return "Discount must be between 0 and 100";
    if (discount > maxDiscount)
      return maxDiscount === 0
        ? "Discounts are not allowed for this service"
        : `Discount cannot exceed ${maxDiscount}% for this service`;

    const tax = Number(taxPercent);
    if (!Number.isFinite(tax) || tax < 0 || tax > 100) return "Tax must be between 0 and 100";

    if (!validUntil || validUntil < toDateInput(new Date()))
      return "Choose an expiry date that is today or later";
    if (totals.subtotal <= 0) return "The quotation total must be greater than zero";
    return null;
  };

  const handleSave = async (andSend) => {
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    const payload = {
      items: form.items.map((i) => ({
        type: i.type,
        description: i.description.trim(),
        qty: Number(i.qty),
        unitPrice: Number(i.unitPrice),
      })),
      discountPercent: Number(form.discountPercent) || 0,
      taxPercent: Number(form.taxPercent) || 0,
      validUntil: new Date(`${form.validUntil}T23:59:59`).toISOString(),
      terms: form.terms.trim(),
    };

    setSaving(true);
    try {
      const res = isEdit
        ? await updateQuotation(id, payload)
        : await createQuotation({ request: request._id, ...payload });
      const saved = res.data.data;

      if (andSend) {
        try {
          await sendQuotation(saved._id);
          toast.success("Quotation sent to customer");
        } catch (err) {
          toast.error(err.response?.data?.message || "Saved as a draft, but sending failed");
          navigate(`/admin/quotations/${saved._id}/edit`, { replace: true });
          return;
        }
      } else {
        toast.success("Draft saved");
      }
      navigate("/admin/quotations");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save quotation");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        to="/admin/quotations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to quotations
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-slate-900">
        {isEdit ? "Edit quotation" : "New quotation"}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Price the request, add any extras, and send it to the customer.
      </p>

      {loading && (
        <div className="mt-6 space-y-4">
          <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
        </div>
      )}

      {!loading && blocked && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-medium text-slate-900">{blocked}</p>
          <div className="mt-4 flex justify-center gap-3">
            <Button variant="outline" onClick={() => navigate("/admin/quotations")}>
              View quotations
            </Button>
            <Button onClick={() => navigate("/admin/requests")}>Go to Request Review</Button>
          </div>
        </div>
      )}

      {!loading && !blocked && !form && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-bold text-slate-900">Choose a request</h2>
          <p className="mt-1 text-sm text-slate-500">
            Only requests that are under review and have no active quotation appear here.
          </p>
          {eligible.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-6 text-center">
              <p className="font-medium text-slate-900">No requests are ready for a quotation</p>
              <p className="mt-1 text-sm text-slate-500">
                Open Request Review, start reviewing a request, and it will appear here.
              </p>
              <Button className="mt-4" onClick={() => navigate("/admin/requests")}>
                Go to Request Review
              </Button>
            </div>
          ) : (
            <select
              value=""
              onChange={(e) => pickRequest(e.target.value)}
              className={`${inputClass} mt-4`}
            >
              <option value="">Select a request...</option>
              {eligible.map((r) => (
                <option key={r._id} value={r._id}>
                  {requestLabel(r)} · {customerName(r)} · {r.service?.name || "Deleted service"}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {!loading && !blocked && form && request && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Quotation for request
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-900">
                    {requestLabel(request)} · {customerName(request)}
                  </p>
                </div>
                {!isEdit && (
                  <button
                    type="button"
                    onClick={changeRequest}
                    className="text-sm font-medium text-blue-600 hover:text-blue-700"
                  >
                    Change
                  </button>
                )}
              </div>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-slate-400">Service</dt>
                  <dd className="font-medium text-slate-800">
                    {request.service?.name || "Deleted service"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Preferred date</dt>
                  <dd className="font-medium text-slate-800">
                    {formatDate(request.preferredDate)} · {request.preferredTime}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-slate-400">Address</dt>
                  <dd className="font-medium text-slate-800">{request.address}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">Items</h2>

              <div className="mt-3 hidden gap-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 sm:grid sm:grid-cols-12">
                <span className="col-span-2">Type</span>
                <span className="col-span-4">Description</span>
                <span className="col-span-1">Qty</span>
                <span className="col-span-2">Unit price</span>
                <span className="col-span-2 text-right">Total</span>
              </div>

              <div className="mt-2 space-y-2">
                {form.items.map((item) => (
                  <div
                    key={item.key}
                    className="grid items-center gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12"
                  >
                    <select
                      value={item.type}
                      onChange={(e) => updateItem(item.key, { type: e.target.value })}
                      className={`${inputClass} sm:col-span-2`}
                    >
                      <option value="Service">Service</option>
                      <option value="Add-on">Add-on</option>
                    </select>
                    <input
                      value={item.description}
                      onChange={(e) => updateItem(item.key, { description: e.target.value })}
                      placeholder="Description"
                      className={`${inputClass} sm:col-span-4`}
                    />
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={item.qty}
                      onChange={(e) => updateItem(item.key, { qty: e.target.value })}
                      className={`${inputClass} sm:col-span-1`}
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.key, { unitPrice: e.target.value })}
                      placeholder="0.00"
                      className={`${inputClass} sm:col-span-2`}
                    />
                    <p className="text-sm font-semibold text-slate-800 sm:col-span-2 sm:text-right">
                      {formatAmount((Number(item.qty) || 0) * (Number(item.unitPrice) || 0))}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      disabled={form.items.length === 1}
                      aria-label="Remove item"
                      className="justify-self-end rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500 sm:col-span-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <Button variant="outline" onClick={addItem} className="mt-3 gap-2">
                <Plus className="h-4 w-4" />
                Add extra item
              </Button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">Pricing and validity</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Discount (%)</label>
                  <input
                    type="number"
                    min="0"
                    max={maxDiscount}
                    value={maxDiscount === 0 ? "0" : form.discountPercent}
                    disabled={maxDiscount === 0}
                    onChange={(e) => setField("discountPercent", e.target.value)}
                    className={`${inputClass} mt-1`}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    {maxDiscount === 0
                      ? "This service does not allow discounts."
                      : `Up to ${maxDiscount}% allowed for this service.`}
                  </p>
                </div>
                <div>
                  <label className={labelClass}>Tax (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.taxPercent}
                    onChange={(e) => setField("taxPercent", e.target.value)}
                    className={`${inputClass} mt-1`}
                  />
                  <p className="mt-1 text-xs text-slate-500">Applied after the discount.</p>
                </div>
                <div>
                  <label className={labelClass}>Valid until</label>
                  <input
                    type="date"
                    min={toDateInput(new Date())}
                    value={form.validUntil}
                    onChange={(e) => setField("validUntil", e.target.value)}
                    className={`${inputClass} mt-1`}
                  />
                  <p className="mt-1 text-xs text-slate-500">Expires at the end of this day.</p>
                </div>
              </div>

              <div className="mt-4">
                <label className={labelClass}>Terms</label>
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={form.terms}
                  onChange={(e) => setField("terms", e.target.value)}
                  className={`${inputClass} mt-1`}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-8">
              <GradientCard lift={false}>
                <div className="p-5">
                  <h2 className="text-base font-bold text-slate-900">Summary</h2>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <dt>Subtotal</dt>
                      <dd>{money(totals.subtotal)}</dd>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <dt>Discount ({Number(form.discountPercent) || 0}%)</dt>
                      <dd>- {money(totals.discountAmount)}</dd>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <dt>Tax ({Number(form.taxPercent) || 0}%)</dt>
                      <dd>{money(totals.taxAmount)}</dd>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold text-slate-900">
                      <dt>Total</dt>
                      <dd>{money(totals.total)}</dd>
                    </div>
                  </dl>

                  <p className="mt-3 text-xs text-slate-500">
                    Valid until {form.validUntil ? formatDate(`${form.validUntil}T00:00:00`) : "—"}
                  </p>

                  <div className="mt-5 space-y-2">
                    <Button
                      className="w-full disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={saving}
                      onClick={() => {
                        const error = validate();
                        if (error) toast.error(error);
                        else setConfirmSend(true);
                      }}
                    >
                      {saving ? "Saving..." : "Save and send to customer"}
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={saving}
                      onClick={() => handleSave(false)}
                    >
                      Save as draft
                    </Button>
                  </div>
                </div>
              </GradientCard>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmSend}
        title="Send quotation to customer?"
        message={`This saves the quotation and sends it to ${customerName(request)}. After sending, it can no longer be edited.`}
        confirmText="Send quotation"
        onConfirm={() => {
          setConfirmSend(false);
          handleSave(true);
        }}
        onCancel={() => setConfirmSend(false)}
      />
    </div>
  );
};

export default QuotationBuilder;