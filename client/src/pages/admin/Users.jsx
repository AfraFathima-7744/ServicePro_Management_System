import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Search } from "lucide-react";
import Button from "../../components/ui/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import StatCard from "../../components/admin/StatCard";
import StatusBadge from "../../components/admin/StatusBadge";
import RoleBadge from "../../components/admin/RoleBadge";
import ToggleStatusButton from "../../components/admin/ToggleStatusButton";
import EmployeeFormModal from "../../components/admin/EmployeeFormModal";
import SkillsModal from "../../components/admin/SkillsModal";
import { getUsers, toggleUserStatus } from "../../services/userService";
import { formatDate } from "../../utils/adminHelpers";

const tabs = [
  { key: "all", label: "All" },
  { key: "customer", label: "Customers" },
  { key: "employee", label: "Employees" },
  { key: "admin", label: "Admins" },
];

const selectClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const initials = (u) =>
  `${u.firstName?.[0] || ""}${u.lastName?.[0] || ""}`.toUpperCase();

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [skillsUser, setSkillsUser] = useState(null);
  const [confirm, setConfirm] = useState({ open: false, user: null });

  const load = useCallback(async () => {
    try {
      const res = await getUsers();
      setUsers(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      all: users.length,
      customer: users.filter((u) => u.role === "customer").length,
      employee: users.filter((u) => u.role === "employee").length,
      admin: users.filter((u) => u.role === "admin").length,
    }),
    [users]
  );

  const inactiveCount = users.filter((u) => !u.isActive).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesTab = tab === "all" || u.role === tab;
      const matchesSearch =
        !q ||
        `${u.firstName} ${u.lastName} ${u.email} ${u.phone || ""}`.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? u.isActive : !u.isActive);
      return matchesTab && matchesSearch && matchesStatus;
    });
  }, [users, tab, search, statusFilter]);

  const handleToggle = async () => {
    const target = confirm.user;
    try {
      await toggleUserStatus(target._id);
      toast.success(target.isActive ? "User deactivated" : "User activated");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update status");
    } finally {
      setConfirm({ open: false, user: null });
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage customers, employees and their account access.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Add employee
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total users" value={users.length} />
        <StatCard label="Customers" value={counts.customer} />
        <StatCard label="Employees" value={counts.employee} />
        <StatCard label="Inactive" value={inactiveCount} />
      </div>

      <div className="mt-8 flex gap-6 overflow-x-auto border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition-colors ${
              tab === t.key
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label} ({counts[t.key]})
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or phone..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={selectClass}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Skills</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading &&
              [1, 2, 3, 4].map((i) => (
                <tr key={i}>
                  <td colSpan={7} className="px-4 py-4">
                    <div className="h-5 animate-pulse rounded bg-slate-100" />
                  </td>
                </tr>
              ))}

            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <p className="font-medium text-slate-900">No users found</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {users.length === 0
                      ? "Add your first employee to get started."
                      : "Try changing your search or filters."}
                  </p>
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                        {initials(u)}
                      </div>
                      <span className="font-medium text-slate-900">
                        {u.firstName} {u.lastName}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-700">{u.email}</p>
                    <p className="text-xs text-slate-400">{u.phone || "No phone"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <RoleBadge role={u.role} />
                  </td>
                  <td className="px-4 py-3">
                    {u.role === "employee" && u.skills?.length ? (
                      <div className="flex flex-wrap gap-1">
                        {u.skills.map((skill) => (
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
                    <StatusBadge status={u.isActive ? "Active" : "Inactive"} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {u.role === "employee" && (
                        <Button
                          variant="outline"
                          className="gap-1.5 px-3 py-1.5"
                          onClick={() => setSkillsUser(u)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Skills
                        </Button>
                      )}
                      {u.role !== "admin" ? (
                        <ToggleStatusButton
                          active={u.isActive}
                          onClick={() => setConfirm({ open: true, user: u })}
                        />
                      ) : (
                        <span className="px-2 py-1.5 text-xs text-slate-400">Protected</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <EmployeeFormModal
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            load();
          }}
        />
      )}

      {skillsUser && (
        <SkillsModal
          user={skillsUser}
          onClose={() => setSkillsUser(null)}
          onSaved={() => {
            setSkillsUser(null);
            load();
          }}
        />
      )}

      <ConfirmModal
        open={confirm.open}
        title={confirm.user?.isActive ? "Deactivate user?" : "Activate user?"}
        message={
          confirm.user?.isActive
            ? `${confirm.user?.firstName} ${confirm.user?.lastName} will no longer be able to sign in. You can activate the account again any time.`
            : `${confirm.user?.firstName} ${confirm.user?.lastName} will be able to sign in again.`
        }
        confirmText={confirm.user?.isActive ? "Deactivate" : "Activate"}
        onConfirm={handleToggle}
        onCancel={() => setConfirm({ open: false, user: null })}
      />
    </div>
  );
};

export default UserManagement;