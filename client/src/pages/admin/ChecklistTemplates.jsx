import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { ChevronDown, ChevronUp, Pencil, Plus, Search } from "lucide-react";
import Button from "../../components/ui/Button";
import StatCard from "../../components/admin/StatCard";
import StatusBadge from "../../components/admin/StatusBadge";
import TemplateEditorModal from "../../components/admin/TemplateEditorModal";
import { getCategoriesAdmin } from "../../services/catalogService";
import { getTemplates } from "../../services/templateService";
import { formatDate } from "../../utils/adminHelpers";

const selectClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const ChecklistTemplates = () => {
  const [categories, setCategories] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(null);
  const [editor, setEditor] = useState(null);

  const load = useCallback(async () => {
    try {
      const [cRes, tRes] = await Promise.all([getCategoriesAdmin(), getTemplates()]);
      setCategories(cRes.data.data);
      setTemplates(tRes.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load templates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byCategory = useMemo(() => {
    const map = {};
    templates.forEach((t) => {
      if (t.category?._id) map[t.category._id] = t;
    });
    return map;
  }, [templates]);

  const readyCount = categories.filter((c) => byCategory[c._id]).length;
  const essentialTotal = templates.reduce(
    (sum, t) => sum + t.tasks.filter((task) => task.essential).length,
    0
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      const matchesSearch = !q || c.name.toLowerCase().includes(q);
      const hasTemplate = Boolean(byCategory[c._id]);
      const matchesFilter =
        filter === "all" || (filter === "ready" ? hasTemplate : !hasTemplate);
      return matchesSearch && matchesFilter;
    });
  }, [categories, byCategory, search, filter]);

  const handleSaved = () => {
    setEditor(null);
    load();
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">SOP Templates</h1>
        <p className="mt-1 text-sm text-slate-500">
          Step-by-step checklists employees follow on every job. One template per
          service category.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Categories" value={categories.length} />
        <StatCard label="Templates ready" value={readyCount} />
        <StatCard label="Missing templates" value={categories.length - readyCount} />
        <StatCard label="Essential tasks" value={essentialTotal} />
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className={selectClass}>
          <option value="all">All categories</option>
          <option value="ready">Template ready</option>
          <option value="missing">Missing template</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Template</th>
              <th className="px-4 py-3">Tasks</th>
              <th className="px-4 py-3">Essential</th>
              <th className="px-4 py-3">Updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading &&
              [1, 2, 3, 4].map((i) => (
                <tr key={i}>
                  <td colSpan={6} className="px-4 py-4">
                    <div className="h-5 animate-pulse rounded bg-slate-100" />
                  </td>
                </tr>
              ))}

            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center">
                  <p className="font-medium text-slate-900">No categories found</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {categories.length === 0
                      ? "Add categories in the Catalog screen first, then create a checklist for each."
                      : "Try changing your search or filter."}
                  </p>
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((c) => {
                const t = byCategory[c._id];
                const isOpen = expanded === c._id;
                const essential = t ? t.tasks.filter((task) => task.essential).length : 0;

                return (
                  <Fragment key={c._id}>
                    <tr className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">{c.name}</span>
                          {c.status === "Inactive" && <StatusBadge status="Inactive" />}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {t ? (
                          <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
                            Ready
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                            No template
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{t ? t.tasks.length : "—"}</td>
                      <td className="px-4 py-3 text-slate-600">{t ? essential : "—"}</td>
                      <td className="px-4 py-3 text-slate-600">{t ? formatDate(t.updatedAt) : "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {t ? (
                            <>
                              <Button
                                variant="outline"
                                className="gap-1.5 px-3 py-1.5"
                                onClick={() => setExpanded(isOpen ? null : c._id)}
                              >
                                {isOpen ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                                {isOpen ? "Hide tasks" : "View tasks"}
                              </Button>
                              <Button
                                className="gap-1.5 px-3 py-1.5"
                                onClick={() => setEditor({ category: c, template: t })}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                            </>
                          ) : (
                            <Button
                              className="gap-1.5 px-3 py-1.5"
                              onClick={() => setEditor({ category: c, template: null })}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Create template
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {t && isOpen && (
                      <tr className="bg-slate-50">
                        <td colSpan={6} className="px-4 py-4">
                          <ol className="space-y-2">
                            {[...t.tasks]
                              .sort((a, b) => a.order - b.order)
                              .map((task, i) => (
                                <li key={`${task.title}-${i}`} className="flex items-center gap-3 text-sm">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                                    {i + 1}
                                  </span>
                                  <span className="text-slate-800">{task.title}</span>
                                  <span
                                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                                      task.essential
                                        ? "bg-blue-100 text-blue-700"
                                        : "bg-slate-200 text-slate-600"
                                    }`}
                                  >
                                    {task.essential ? "Essential" : "Optional"}
                                  </span>
                                </li>
                              ))}
                          </ol>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>

      {editor && (
        <TemplateEditorModal
          category={editor.category}
          template={editor.template}
          onClose={() => setEditor(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
};

export default ChecklistTemplates;