import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Search } from "lucide-react";
import Button from "../../components/ui/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import StatusBadge from "../../components/admin/StatusBadge";
import ServiceFormModal from "../../components/admin/ServiceFormModal";
import CategoryPanel from "../../components/admin/CategoryPanel";
import GradientCard from "../../components/admin/GradientCard";
import ToggleStatusButton from "../../components/admin/ToggleStatusButton";
import {
  getCategoriesAdmin,
  getServicesAdmin,
  toggleServiceStatus,
} from "../../services/catalogService";

const StatCard = ({ label, value }) => (
  <GradientCard>
    <div className="p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  </GradientCard>
);

const selectClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const Catalog = () => {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("services");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState({ open: false, service: null });

  const load = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([getServicesAdmin(), getCategoriesAdmin()]);
      setServices(sRes.data.data);
      setCategories(cRes.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load catalog");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      services.filter((s) => {
        const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === "all" || s.status === statusFilter;
        const matchesCategory =
          categoryFilter === "all" || s.category?._id === categoryFilter;
        return matchesSearch && matchesStatus && matchesCategory;
      }),
    [services, search, statusFilter, categoryFilter]
  );

  const activeCount = services.filter((s) => s.status === "Active").length;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (service) => {
    setEditing(service);
    setFormOpen(true);
  };

  const handleSaved = () => {
    setFormOpen(false);
    setEditing(null);
    load();
  };

  const handleToggle = async () => {
    const service = confirm.service;
    try {
      await toggleServiceStatus(service._id);
      toast.success(
        service.status === "Active" ? "Service deactivated" : "Service activated"
      );
      setConfirm({ open: false, service: null });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update status");
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Catalog Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage the services and categories customers can request.
          </p>
        </div>
        {tab === "services" && (
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Add service
          </Button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total services" value={services.length} />
        <StatCard label="Active" value={activeCount} />
        <StatCard label="Inactive" value={services.length - activeCount} />
        <StatCard label="Categories" value={categories.length} />
      </div>

      <div className="mt-8 flex gap-6 border-b border-slate-200">
        {[
          { key: "services", label: "Services" },
          { key: "categories", label: "Categories" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition-colors ${
              tab === t.key
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "categories" ? (
          <CategoryPanel categories={categories} onChanged={load} />
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search services..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={selectClass}
              >
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={selectClass}
              >
                <option value="all">All statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Base price</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Skills</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading &&
                    [1, 2, 3, 4].map((i) => (
                      <tr key={i}>
                        <td colSpan={8} className="px-4 py-4">
                          <div className="h-5 animate-pulse rounded bg-slate-100" />
                        </td>
                      </tr>
                    ))}

                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center">
                        <p className="font-medium text-slate-900">No services found</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {services.length === 0
                            ? "Add your first service to get started."
                            : "Try changing your search or filters."}
                        </p>
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    filtered.map((s) => (
                      <tr key={s._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {s.category?.name || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {Number(s.basePrice).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{s.durationLabel || `${s.durationHrs} hrs`}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {s.discountable ? `Up to ${s.maxDiscountPercent}%` : "No"}
                        </td>
                        <td className="px-4 py-3">
                          {s.requiredSkills?.length ? (
                            <div className="flex flex-wrap gap-1">
                              {s.requiredSkills.map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={s.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              className="gap-1.5 px-3 py-1.5"
                              onClick={() => openEdit(s)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <ToggleStatusButton
  active={s.status === "Active"}
  onClick={() => setConfirm({ open: true, service: s })}
/>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {formOpen && (
        <ServiceFormModal
          service={editing}
          categories={categories}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}

      <ConfirmModal
        open={confirm.open}
        title={
          confirm.service?.status === "Active" ? "Deactivate service?" : "Activate service?"
        }
        message={
          confirm.service?.status === "Active"
            ? `"${confirm.service?.name}" will be hidden from customers. You can activate it again any time.`
            : `"${confirm.service?.name}" will become visible to customers again.`
        }
        confirmText={confirm.service?.status === "Active" ? "Deactivate" : "Activate"}
        onConfirm={handleToggle}
        onCancel={() => setConfirm({ open: false, service: null })}
      />
    </div>
  );
};

export default Catalog;