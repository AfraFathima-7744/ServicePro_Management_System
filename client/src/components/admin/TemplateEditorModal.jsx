import { useState } from "react";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import Button from "../ui/Button";
import { createTemplate, updateTemplate } from "../../services/templateService";

let keyCounter = 0;
const nextKey = () => `task-${++keyCounter}`;

const starterTasks = [
  "Inspect the site and take before photos",
  "Complete the service work",
  "Clean up the work area",
  "Take after photos and confirm with the customer",
];

const buildRows = (template) =>
  template
    ? [...template.tasks]
        .sort((a, b) => a.order - b.order)
        .map((t) => ({ key: nextKey(), title: t.title, essential: t.essential }))
    : starterTasks.map((title) => ({ key: nextKey(), title, essential: true }));

const iconButton =
  "rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

const TemplateEditorModal = ({ category, template, onClose, onSaved }) => {
  const isEdit = Boolean(template);
  const [rows, setRows] = useState(() => buildRows(template));
  const [saving, setSaving] = useState(false);

  const updateRow = (key, patch) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const removeRow = (key) => setRows((prev) => prev.filter((r) => r.key !== key));

  const moveRow = (index, direction) =>
    setRows((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  const addRow = () =>
    setRows((prev) => [...prev, { key: nextKey(), title: "", essential: true }]);

  const essentialCount = rows.filter((r) => r.essential).length;

  const validate = () => {
    if (rows.length === 0) return "Add at least one task";
    const seen = new Set();
    for (let i = 0; i < rows.length; i++) {
      const title = rows[i].title.trim();
      if (!title) return `Task ${i + 1} needs a title`;
      if (title.length > 120) return `Task ${i + 1} is too long (max 120 characters)`;
      const k = title.toLowerCase();
      if (seen.has(k)) return `"${title}" is added twice`;
      seen.add(k);
    }
    return null;
  };

  const handleSave = async () => {
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    const tasks = rows.map((r, i) => ({
      title: r.title.trim(),
      essential: r.essential,
      order: i,
    }));

    setSaving(true);
    try {
      if (isEdit) {
        await updateTemplate(template._id, { tasks });
      } else {
        await createTemplate({ category: category._id, tasks });
      }
      toast.success(isEdit ? "Template updated" : "Template created");
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save template");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-6 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isEdit ? "Edit" : "Create"} checklist template
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Category: <span className="font-semibold text-slate-800">{category.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <p className="mb-3 rounded-lg bg-blue-50 px-3 py-2 text-xs leading-5 text-blue-800">
            Essential tasks must be completed before an employee can close the job.
            Changes apply to bookings assigned from now on.
            {!isEdit && " Starter steps are added for you. Edit them as needed."}
          </p>

          <ul className="space-y-2">
            {rows.map((row, i) => (
              <li
                key={row.key}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:flex-nowrap"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                  {i + 1}
                </span>
                <input
                  value={row.title}
                  maxLength={120}
                  onChange={(e) => updateRow(row.key, { title: e.target.value })}
                  placeholder="Describe the task"
                  className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
                <label className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={row.essential}
                    onChange={(e) => updateRow(row.key, { essential: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Essential
                </label>
                <div className="flex shrink-0">
                  <button
                    type="button"
                    className={iconButton}
                    disabled={i === 0}
                    onClick={() => moveRow(i, -1)}
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={i === rows.length - 1}
                    onClick={() => moveRow(i, 1)}
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={`${iconButton} hover:!bg-red-50 hover:!text-red-600`}
                    onClick={() => removeRow(row.key)}
                    aria-label="Remove task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {rows.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 py-6 text-center text-sm text-slate-500">
              No tasks yet. Add the first step below.
            </p>
          )}

          <Button variant="outline" onClick={addRow} className="mt-3 gap-2">
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 p-6 pt-4">
          <p className="text-xs text-slate-500">
            {rows.length} {rows.length === 1 ? "task" : "tasks"} · {essentialCount} essential
          </p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : isEdit ? "Save changes" : "Create template"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplateEditorModal;