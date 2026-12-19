import { useState } from "react";
import toast from "react-hot-toast";
import { Plus, Trash2, X } from "lucide-react";
import Button from "../ui/Button";
import { createService, updateService } from "../../services/catalogService";
import SkillPicker from "./SkillPicker";
import { useSkillOptions } from "../../utils/useSkillOptions";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";
const labelClass = "block text-sm font-medium text-slate-700";

let keyCounter = 0;
const nextKey = () => `k-${++keyCounter}`;
const textItem = (text = "") => ({ key: nextKey(), text });
const textItems = (list) => (list || []).map((t) => textItem(t));
const toList = (items) => items.map((i) => i.text.trim()).filter(Boolean);

const emptyForm = () => ({
  name: "",
  category: "",
  coverImage: "",
  basePrice: "",
  durationHrs: "",
  durationLabel: "",
  discountable: false,
  maxDiscountPercent: "0",
  requiredSkills: [],
  shortDescription: "",
  description: "",
  warranty: "",
  features: [textItem(), textItem(), textItem()],
  excluded: [],
  prerequisites: [],
  toolsRequired: [],
  safetyPrecautions: [],
  faqs: [],
  addOns: [],
  status: "Active",
});

const toForm = (s) => ({
  name: s.name || "",
  category: s.category?._id || "",
  coverImage: s.coverImage || "",
  basePrice: s.basePrice ?? "",
  durationHrs: s.durationHrs ?? "",
  durationLabel: s.durationLabel || "",
  discountable: Boolean(s.discountable),
  maxDiscountPercent: String(s.maxDiscountPercent ?? 0),
  requiredSkills: s.requiredSkills || [],
  shortDescription: s.shortDescription || "",
  description: s.description || "",
  warranty: s.warranty || "",
  features: textItems(s.features),
  excluded: textItems(s.excluded),
  prerequisites: textItems(s.prerequisites),
  toolsRequired: textItems(s.toolsRequired),
  safetyPrecautions: textItems(s.safetyPrecautions),
  faqs: (s.faqs || []).map((f) => ({ key: nextKey(), question: f.question, answer: f.answer })),
  addOns: (s.addOns || []).map((a) => ({ key: nextKey(), name: a.name, price: String(a.price) })),
  status: s.status || "Active",
});

const Section = ({ title, hint, children }) => (
  <section className="rounded-xl border border-slate-200 p-4 sm:p-5">
    <h3 className="text-sm font-bold text-slate-900">{title}</h3>
    {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    <div className="mt-4 space-y-4">{children}</div>
  </section>
);

const RemoveButton = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Remove"
    className="shrink-0 rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
  >
    <Trash2 className="h-4 w-4" />
  </button>
);

const ListEditor = ({ label, hint, items, setItems, placeholder, max = 15 }) => (
  <div>
    <div className="flex items-baseline justify-between">
      <label className={labelClass}>{label}</label>
      <span className="text-xs text-slate-400">
        {items.length}/{max}
      </span>
    </div>
    {hint && <p className="text-xs text-slate-500">{hint}</p>}
    <div className="mt-2 space-y-2">
      {items.map((item) => (
        <div key={item.key} className="flex gap-2">
          <input
            value={item.text}
            maxLength={200}
            placeholder={placeholder}
            onChange={(e) =>
              setItems(items.map((x) => (x.key === item.key ? { ...x, text: e.target.value } : x)))
            }
            className={`${inputClass} mt-0`}
          />
          <RemoveButton onClick={() => setItems(items.filter((x) => x.key !== item.key))} />
        </div>
      ))}
    </div>
    <Button
      variant="outline"
      onClick={() => setItems([...items, textItem()])}
      disabled={items.length >= max}
      className="mt-2 gap-1.5 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Plus className="h-3.5 w-3.5" />
      Add
    </Button>
  </div>
);

const ServiceFormModal = ({ service, categories, onClose, onSaved }) => {
  const isEdit = Boolean(service);
  const [form, setForm] = useState(() => (service ? toForm(service) : emptyForm()));
  const [saving, setSaving] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);
  const skillOptions = useSkillOptions();

  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const categoryOptions = categories.filter(
    (c) => c.status === "Active" || c._id === form.category
  );

  const updateFaq = (key, patch) =>
    set("faqs", form.faqs.map((f) => (f.key === key ? { ...f, ...patch } : f)));
  const updateAddOn = (key, patch) =>
    set("addOns", form.addOns.map((a) => (a.key === key ? { ...a, ...patch } : a)));

  const validate = () => {
    const f = form;
    if (!f.name.trim()) return "Service name is required";
    if (!f.category) return "Please select a category";
    if (f.basePrice === "" || !Number.isFinite(Number(f.basePrice)) || Number(f.basePrice) < 0)
      return "Enter a valid base price";
    if (f.durationHrs === "" || !(Number(f.durationHrs) > 0))
      return "Estimated duration must be greater than 0 hours";
    if (f.discountable) {
      const d = Number(f.maxDiscountPercent);
      if (!Number.isFinite(d) || d < 0 || d > 100) return "Maximum discount must be between 0 and 100";
    }
    for (const faq of f.faqs) {
      const q = faq.question.trim();
      const a = faq.answer.trim();
      if ((q || a) && !(q && a)) return "Every FAQ needs both a question and an answer";
    }
    for (const a of f.addOns) {
      const n = a.name.trim();
      if (!n && a.price === "") continue;
      if (!n) return "Every add-on needs a name";
      if (a.price === "" || !(Number(a.price) >= 0)) return `Add-on "${n}" needs a price of 0 or more`;
    }
    if (f.status === "Active") {
      const hint = " (or save it as Inactive to keep it as a draft)";
      if (!f.coverImage.trim()) return `Add a cover image link to publish this service${hint}`;
      if (f.shortDescription.trim().length < 20)
        return `Write a short description of at least 20 characters${hint}`;
      if (f.description.trim().length < 60)
        return `Write a full description of at least 60 characters${hint}`;
      if (toList(f.features).length < 3) return `List at least 3 included features${hint}`;
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    const hours = Number(form.durationHrs);
    const payload = {
      name: form.name.trim(),
      category: form.category,
      coverImage: form.coverImage.trim(),
      basePrice: Number(form.basePrice),
      durationHrs: hours,
      durationLabel: form.durationLabel.trim() || `${hours} ${hours === 1 ? "Hour" : "Hours"}`,
      discountable: form.discountable,
      maxDiscountPercent: form.discountable ? Number(form.maxDiscountPercent) : 0,
      requiredSkills: form.requiredSkills,
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      warranty: form.warranty.trim(),
      features: toList(form.features),
      excluded: toList(form.excluded),
      prerequisites: toList(form.prerequisites),
      toolsRequired: toList(form.toolsRequired),
      safetyPrecautions: toList(form.safetyPrecautions),
      faqs: form.faqs
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer),
      addOns: form.addOns
        .filter((a) => a.name.trim())
        .map((a) => ({ name: a.name.trim(), price: Number(a.price) })),
      status: form.status,
    };

    setSaving(true);
    try {
      if (isEdit) await updateService(service._id, payload);
      else await createService(payload);

      toast.success(
        form.status === "Active"
          ? isEdit
            ? "Service updated"
            : "Service created and visible to customers"
          : "Saved as a draft. Customers cannot see it yet"
      );
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save service");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isEdit ? "Edit service" : "Add new service"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              These details appear on the customer service cards and the service details page.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="service-form" onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-5">
          <Section title="Basic information">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Service name</label>
                <input
                  value={form.name}
                  maxLength={120}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="AC Maintenance"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Category</label>
                <select
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select category</option>
                  {categoryOptions.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass}>Cover image link</label>
              <input
                value={form.coverImage}
                onChange={(e) => {
                  set("coverImage", e.target.value);
                  setImageBroken(false);
                }}
                placeholder="/images/services/ac-maintenance.jpg or https://..."
                className={inputClass}
              />
              {form.coverImage.trim() && (
                <div className="mt-2">
                  {imageBroken ? (
                    <p className="text-xs text-slate-500">
                      Preview not available here. The link is saved exactly as typed.
                    </p>
                  ) : (
                    <img
                      src={form.coverImage.trim()}
                      alt="Cover preview"
                      onError={() => setImageBroken(true)}
                      className="h-28 w-48 rounded-lg border border-slate-200 object-cover"
                    />
                  )}
                </div>
              )}
            </div>
          </Section>

          <Section title="Pricing and duration">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelClass}>Starting price</label>
                <input
                  type="number"
                  min="0"
                  value={form.basePrice}
                  onChange={(e) => set("basePrice", e.target.value)}
                  placeholder="6500"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Estimated duration (hours)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.durationHrs}
                  onChange={(e) => set("durationHrs", e.target.value)}
                  placeholder="2"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Duration label (shown on cards)</label>
                <input
                  value={form.durationLabel}
                  maxLength={60}
                  onChange={(e) => set("durationLabel", e.target.value)}
                  placeholder="1 - 2 Hours"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Extra skills (optional)</label>
              <div className="mt-1">
                <SkillPicker
                  value={form.requiredSkills}
                  onChange={(v) => set("requiredSkills", v)}
                  options={skillOptions}
                />
              </div>
                            <p className="mt-1 text-xs text-slate-500">
                Employees whose skill matches this service's category can always be assigned. Add
                extra skills here to let people with other skills qualify too.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.discountable}
                  onChange={(e) => set("discountable", e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Allow discounts on this service
              </label>
              {form.discountable && (
                <div className="mt-3 max-w-xs">
                  <label className={labelClass}>Maximum discount (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.maxDiscountPercent}
                    onChange={(e) => set("maxDiscountPercent", e.target.value)}
                    className={inputClass}
                  />
                </div>
              )}
            </div>
          </Section>

          <Section title="Descriptions">
            <div>
              <div className="flex justify-between">
                <label className={labelClass}>Short description (for the card)</label>
                <span className="text-xs text-slate-400">{form.shortDescription.length}/250</span>
              </div>
              <textarea
                rows={2}
                maxLength={250}
                value={form.shortDescription}
                onChange={(e) => set("shortDescription", e.target.value)}
                placeholder="One sentence that explains the service."
                className={inputClass}
              />
            </div>
            <div>
              <div className="flex justify-between">
                <label className={labelClass}>Full description (for the details page)</label>
                <span className="text-xs text-slate-400">{form.description.length}/2000</span>
              </div>
              <textarea
                rows={5}
                maxLength={2000}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="What the service involves, step by step."
                className={inputClass}
              />
            </div>
          </Section>

          <Section title="What customers get">
            <ListEditor
              label="Included features"
              hint="At least 3 are needed to publish."
              items={form.features}
              setItems={(v) => set("features", v)}
              placeholder="Outdoor condenser coil jet wash"
            />
            <ListEditor
              label="Not included"
              items={form.excluded}
              setItems={(v) => set("excluded", v)}
              placeholder="Gas refill and replacement parts"
            />
          </Section>

          <Section title="Preparation and safety">
            <ListEditor
              label="Site prerequisites"
              hint="What the customer should prepare before the visit."
              items={form.prerequisites}
              setItems={(v) => set("prerequisites", v)}
              placeholder="Clear access to the indoor and outdoor units"
            />
            <ListEditor
              label="Tools required"
              items={form.toolsRequired}
              setItems={(v) => set("toolsRequired", v)}
              placeholder="High-pressure jet washer"
            />
            <ListEditor
              label="Safety precautions"
              items={form.safetyPrecautions}
              setItems={(v) => set("safetyPrecautions", v)}
              placeholder="Power is isolated before cleaning"
            />
          </Section>

          <Section title="Frequently asked questions">
            <div className="space-y-3">
              {form.faqs.map((f) => (
                <div key={f.key} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex gap-2">
                    <input
                      value={f.question}
                      maxLength={200}
                      onChange={(e) => updateFaq(f.key, { question: e.target.value })}
                      placeholder="Question"
                      className={`${inputClass} mt-0`}
                    />
                    <RemoveButton onClick={() => set("faqs", form.faqs.filter((x) => x.key !== f.key))} />
                  </div>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={f.answer}
                    onChange={(e) => updateFaq(f.key, { answer: e.target.value })}
                    placeholder="Answer"
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              onClick={() => set("faqs", [...form.faqs, { key: nextKey(), question: "", answer: "" }])}
              disabled={form.faqs.length >= 10}
              className="gap-1.5 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add FAQ
            </Button>
          </Section>

          <Section title="Optional add-ons" hint="Extras the customer can add to a quotation.">
            <div className="space-y-2">
              {form.addOns.map((a) => (
                <div key={a.key} className="flex gap-2">
                  <input
                    value={a.name}
                    maxLength={120}
                    onChange={(e) => updateAddOn(a.key, { name: e.target.value })}
                    placeholder="Add-on name"
                    className={`${inputClass} mt-0`}
                  />
                  <input
                    type="number"
                    min="0"
                    value={a.price}
                    onChange={(e) => updateAddOn(a.key, { price: e.target.value })}
                    placeholder="Price"
                    className={`${inputClass} mt-0 w-32`}
                  />
                  <RemoveButton onClick={() => set("addOns", form.addOns.filter((x) => x.key !== a.key))} />
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              onClick={() => set("addOns", [...form.addOns, { key: nextKey(), name: "", price: "" }])}
              disabled={form.addOns.length >= 10}
              className="gap-1.5 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add add-on
            </Button>
          </Section>

          <Section title="Warranty and visibility">
            <div>
              <label className={labelClass}>Warranty</label>
              <input
                value={form.warranty}
                maxLength={300}
                onChange={(e) => set("warranty", e.target.value)}
                placeholder="30-Day Cooling Performance & Leak-Free Guarantee"
                className={inputClass}
              />
            </div>
            <div className="max-w-md">
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
                className={inputClass}
              >
                <option value="Active">Active: visible to customers</option>
                <option value="Inactive">Inactive: draft, hidden from customers</option>
              </select>
            </div>
          </Section>
        </form>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 p-5">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="service-form"
            disabled={saving}
            className="disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : isEdit ? "Save changes" : "Create service"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ServiceFormModal;