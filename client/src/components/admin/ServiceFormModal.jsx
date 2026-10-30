import { useState } from "react";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import Button from "../ui/Button";
import { createService, updateService } from "../../services/catalogService";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";
const labelClass = "block text-sm font-medium text-slate-700";

const emptyForm = {
  name: "",
  category: "",
  coverImage: "",
  basePrice: "",
  durationHrs: "",
  discountable: false,
  maxDiscountPercent: 0,
  requiredSkills: "",
};

const toForm = (service) =>
  service
    ? {
        name: service.name,
        category: service.category?._id || "",
        coverImage: service.coverImage || "",
        basePrice: service.basePrice,
        durationHrs: service.durationHrs,
        discountable: service.discountable,
        maxDiscountPercent: service.maxDiscountPercent,
        requiredSkills: (service.requiredSkills || []).join(", "),
      }
    : emptyForm;

const ServiceFormModal = ({ service, categories, onClose, onSaved }) => {
  const isEdit = Boolean(service);
  const [form, setForm] = useState(() => toForm(service));
  const [saving, setSaving] = useState(false);

  const setField = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const categoryOptions = categories.filter(
    (c) => c.status === "Active" || c._id === form.category
  );

  const validate = () => {
    if (!form.name.trim()) return "Service name is required";
    if (!form.category) return "Please select a category";
    if (form.basePrice === "" || Number(form.basePrice) < 0)
      return "Enter a valid base price";
    if (form.durationHrs === "" || Number(form.durationHrs) <= 0)
      return "Duration must be greater than 0 hours";
    if (
      form.discountable &&
      (Number(form.maxDiscountPercent) < 0 || Number(form.maxDiscountPercent) > 100)
    )
      return "Max discount must be between 0 and 100";
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      coverImage: form.coverImage.trim(),
      basePrice: Number(form.basePrice),
      durationHrs: Number(form.durationHrs),
      discountable: form.discountable,
      maxDiscountPercent: form.discountable ? Number(form.maxDiscountPercent) : 0,
      requiredSkills: form.requiredSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    setSaving(true);
    try {
      if (isEdit) {
        await updateService(service._id, payload);
      } else {
        await createService(payload);
      }
      toast.success(isEdit ? "Service updated" : "Service created");
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save service");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {isEdit ? "Edit service" : "Add new service"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Service name</label>
              <input
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="Home Deep Cleaning"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Category</label>
              <select
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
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
            <div>
              <label className={labelClass}>Base price</label>
              <input
                type="number"
                min="0"
                value={form.basePrice}
                onChange={(e) => setField("basePrice", e.target.value)}
                placeholder="1500"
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
                onChange={(e) => setField("durationHrs", e.target.value)}
                placeholder="4"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Required skills</label>
            <input
              value={form.requiredSkills}
              onChange={(e) => setField("requiredSkills", e.target.value)}
              placeholder="Cleaning, Plumbing (comma separated)"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Cover image URL</label>
            <input
              value={form.coverImage}
              onChange={(e) => setField("coverImage", e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
            <p className="mt-1 text-xs text-slate-500">
              Paste an image link for now. File upload will be added later.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.discountable}
                onChange={(e) => setField("discountable", e.target.checked)}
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
                  onChange={(e) => setField("maxDiscountPercent", e.target.value)}
                  className={inputClass}
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : isEdit ? "Save changes" : "Create service"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ServiceFormModal;