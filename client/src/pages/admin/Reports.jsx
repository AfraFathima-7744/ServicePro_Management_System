import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Download, RefreshCw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Button from "../../components/ui/Button";
import StatCard from "../../components/admin/StatCard";
import StatusBadge from "../../components/admin/StatusBadge";
import { getReport } from "../../services/adminReportService";
import { downloadCsv } from "../../utils/csvExport";
import { useChartTheme } from "../../utils/useChartTheme";
import {
  CURRENCY,
  formatAmount,
  formatDate,
  money,
  toDateInput,
} from "../../utils/adminHelpers";

const TABS = [
  { key: "customers", label: "Customers" },
  { key: "services", label: "Services" },
  { key: "staff", label: "Staff" },
  { key: "finance", label: "Finance" },
];

const METHOD_COLORS = {
  Cash: "#16A34A",
  "Bank Transfer": "#2563EB",
  "Card Reference": "#7C3AED",
};

const monthLabel = (key) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString("en-GB", {
    month: "short",
    year: "2-digit",
  });

const compact = (n) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

const initials = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const Panel = ({ title, subtitle, className = "", children }) => (
  <div className={`rounded-xl border border-slate-200 bg-white p-5 ${className}`}>
    <h2 className="text-base font-bold text-slate-900">{title}</h2>
    {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
    <div className="mt-4">{children}</div>
  </div>
);

const NoData = () => (
  <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400">
    No data yet
  </div>
);

const Table = ({ head, children }) => (
  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
        <tr>
          {head.map((h) => (
            <th key={h.label} className={`px-4 py-3 ${h.right ? "text-right" : ""}`}>
              {h.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">{children}</tbody>
    </table>
  </div>
);

const EmptyRow = ({ cols, text }) => (
  <tr>
    <td colSpan={cols} className="px-4 py-10 text-center text-slate-500">
      {text}
    </td>
  </tr>
);

const ProgressBar = ({ value }) => (
  <div className="flex items-center gap-2">
    <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
      <div
        className="h-full rounded-full bg-green-600"
        style={{ width: `${Math.min(100, value)}%` }}
      />
    </div>
    <span className="text-xs font-medium text-slate-600">{value}%</span>
  </div>
);

/* ---------------- Customers ---------------- */
const CustomersView = ({ data, chart }) => {
  const { summary, signupsByMonth, topCustomers } = data;
  const series = signupsByMonth.map((m) => ({
    name: monthLabel(m.month),
    customers: m.customers,
  }));

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total customers" value={summary.total} />
        <StatCard label="New (last 30 days)" value={summary.new30d} />
        <StatCard label="Repeat customers" value={summary.repeat} />
        <StatCard label="Repeat rate" value={`${summary.repeatRate}%`} />
      </div>
      <p className="mt-3 text-xs text-slate-500">
        A repeat customer has made two or more requests (cancelled requests are not counted).{" "}
        {summary.repeat} of the {summary.withRequests} customers who have requested a service are
        repeat customers.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="New customers per month" subtitle="Sign-ups, last 6 months">
          <div className="h-64">
            {series.every((d) => !d.customers) ? (
              <NoData />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
                  <XAxis dataKey="name" {...chart.axis} />
                  <YAxis allowDecimals={false} width={32} {...chart.axis} />
                  <Tooltip contentStyle={chart.tooltip} />
                  <Bar dataKey="customers" name="New customers" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>

        <Panel title="Top customers" subtitle="By number of requests">
          {topCustomers.length === 0 ? (
            <p className="text-sm text-slate-500">No requests have been made yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {topCustomers.map((c, i) => (
                <li key={`${c.email}-${i}`} className="flex items-center gap-3 py-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{c.name}</p>
                    <p className="truncate text-xs text-slate-400">{c.email}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-700">
                    {c.requests} {c.requests === 1 ? "request" : "requests"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
};

/* ---------------- Services ---------------- */
const ServicesView = ({ data }) => {
  const { rows, totals } = data;
  const rate = totals.requests
    ? Math.round((totals.completed / totals.requests) * 1000) / 10
    : 0;

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Requests" value={totals.requests} />
        <StatCard label="Completed jobs" value={totals.completed} />
        <StatCard label={`Invoiced (${CURRENCY})`} value={formatAmount(totals.invoiced)} />
        <StatCard label="Completion rate" value={`${rate}%`} />
      </div>

      <div className="mt-6">
        <Table
          head={[
            { label: "Service" },
            { label: "Status" },
            { label: "Requests", right: true },
            { label: "Completed", right: true },
            { label: "Completion rate" },
            { label: `Invoiced (${CURRENCY})`, right: true },
          ]}
        >
          {rows.length === 0 && <EmptyRow cols={6} text="No services yet." />}
          {rows.map((r) => (
            <tr key={r.serviceId} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
              <td className="px-4 py-3">
                <StatusBadge status={r.status || "Inactive"} />
              </td>
              <td className="px-4 py-3 text-right text-slate-700">{r.requests}</td>
              <td className="px-4 py-3 text-right text-slate-700">{r.completed}</td>
              <td className="px-4 py-3">
                <ProgressBar value={r.completionRate} />
              </td>
              <td className="px-4 py-3 text-right font-medium text-slate-800">
                {formatAmount(r.invoiced)}
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
};

/* ---------------- Staff ---------------- */
const StaffView = ({ data }) => {
  const { rows, notes } = data;
  const sum = (key) => rows.reduce((s, r) => s + (r[key] || 0), 0);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Employees" value={rows.length} />
        <StatCard label="Active employees" value={rows.filter((r) => r.isActive).length} />
        <StatCard label="Jobs completed" value={sum("completed")} />
        <StatCard label="Hours scheduled" value={Math.round(sum("hoursScheduled") * 10) / 10} />
      </div>

      {notes?.length > 0 && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {notes.join(" ")}
        </div>
      )}

      <div className="mt-6">
        <Table
          head={[
            { label: "Employee" },
            { label: "Skills" },
            { label: "Assigned", right: true },
            { label: "Completed", right: true },
            { label: "Hours scheduled", right: true },
            { label: "Attendance hours", right: true },
            { label: "Rating", right: true },
            { label: "Status" },
          ]}
        >
          {rows.length === 0 && <EmptyRow cols={8} text="No employees yet. Add one in Users." />}
          {rows.map((r) => (
            <tr key={r.employeeId} className="hover:bg-slate-50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                    {initials(r.name)}
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{r.name}</p>
                    <p className="text-xs text-slate-400">{r.email}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3">
                {r.skills.length ? (
                  <div className="flex flex-wrap gap-1">
                    {r.skills.map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </td>
              <td className="px-4 py-3 text-right text-slate-700">{r.assigned}</td>
              <td className="px-4 py-3 text-right text-slate-700">{r.completed}</td>
              <td className="px-4 py-3 text-right text-slate-700">{r.hoursScheduled}</td>
              <td className="px-4 py-3 text-right text-slate-500">{r.attendanceHours ?? "—"}</td>
              <td className="px-4 py-3 text-right text-slate-500">{r.averageRating ?? "—"}</td>
              <td className="px-4 py-3">
                <StatusBadge status={r.isActive ? "Active" : "Inactive"} />
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
};

/* ---------------- Finance ---------------- */
const FinanceView = ({ data, chart }) => {
  const { summary, monthly, byStatus, byMethod, recentPayments } = data;
  const series = monthly.map((m) => ({
    name: monthLabel(m.month),
    invoiced: m.invoiced,
    collected: m.collected,
  }));

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={`Invoiced (${CURRENCY})`} value={formatAmount(summary.invoiced)} />
        <StatCard label={`Collected (${CURRENCY})`} value={formatAmount(summary.collected)} />
        <StatCard label={`Outstanding (${CURRENCY})`} value={formatAmount(summary.outstanding)} />
        <StatCard label="Collection rate" value={`${summary.collectionRate}%`} />
      </div>

      {summary.overdueCount > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span>
            {summary.overdueCount} overdue {summary.overdueCount === 1 ? "invoice" : "invoices"} with{" "}
            {money(summary.overdueAmount)} still outstanding.
          </span>
          <Link to="/admin/invoices" className="font-semibold underline">
            View invoices
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Invoiced versus collected"
          subtitle={`Last 12 months (${CURRENCY})`}
        >
          <div className="h-64">
            {series.every((d) => !d.invoiced && !d.collected) ? (
              <NoData />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
                  <XAxis dataKey="name" {...chart.axis} />
                  <YAxis tickFormatter={compact} width={48} {...chart.axis} />
                  <Tooltip formatter={(v) => money(v)} contentStyle={chart.tooltip} />
                  <Legend iconType="circle" />
                  <Bar dataKey="invoiced" name="Invoiced" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="collected" name="Collected" fill="#16A34A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>

        <Panel title="Payments by method" subtitle="All time">
          <div className="h-64">
            {byMethod.length === 0 ? (
              <NoData />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byMethod} dataKey="amount" nameKey="method" innerRadius={55} outerRadius={85} paddingAngle={2}>
                    {byMethod.map((m) => (
                      <Cell key={m.method} fill={METHOD_COLORS[m.method] || "#94A3B8"} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => money(v)} contentStyle={chart.tooltip} />
                  <Legend iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Invoices by status">
          {byStatus.length === 0 ? (
            <p className="text-sm text-slate-500">No invoices yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {byStatus.map((s) => (
                <li key={s.status} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-slate-700">{s.status}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                    {s.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-2" title="Recent payments" subtitle="Latest five">
          {recentPayments.length === 0 ? (
            <p className="text-sm text-slate-500">No payments recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentPayments.map((p) => (
                <li key={p.paymentNo} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{p.paymentNo}</p>
                    <p className="text-xs text-slate-400">
                      {p.invoiceNo} · {p.method} · {formatDate(p.date)}
                    </p>
                  </div>
                  <span className="font-semibold text-green-700">{money(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
};

/* ---------------- CSV export setup ---------------- */
const exportConfig = (tab, data) => {
  switch (tab) {
    case "customers":
      return {
        name: "top-customers",
        rows: data.topCustomers,
        columns: [
          { label: "Rank", value: (r, i) => i + 1 },
          { label: "Customer", value: (r) => r.name },
          { label: "Email", value: (r) => r.email },
          { label: "Requests", value: (r) => r.requests },
        ],
      };
    case "services":
      return {
        name: "services-report",
        rows: data.rows,
        columns: [
          { label: "Service", value: (r) => r.name },
          { label: "Status", value: (r) => r.status },
          { label: "Requests", value: (r) => r.requests },
          { label: "Completed", value: (r) => r.completed },
          { label: "Completion rate (%)", value: (r) => r.completionRate },
          { label: `Invoiced (${CURRENCY})`, value: (r) => r.invoiced },
        ],
      };
    case "staff":
      return {
        name: "staff-report",
        rows: data.rows,
        columns: [
          { label: "Employee", value: (r) => r.name },
          { label: "Email", value: (r) => r.email },
          { label: "Skills", value: (r) => r.skills.join("; ") },
          { label: "Status", value: (r) => (r.isActive ? "Active" : "Inactive") },
          { label: "Jobs assigned", value: (r) => r.assigned },
          { label: "Jobs completed", value: (r) => r.completed },
          { label: "Hours scheduled", value: (r) => r.hoursScheduled },
          { label: "Attendance hours", value: (r) => r.attendanceHours },
          { label: "Average rating", value: (r) => r.averageRating },
        ],
      };
    default:
      return {
        name: "finance-monthly",
        rows: data.monthly,
        columns: [
          { label: "Month", value: (r) => r.month },
          { label: `Invoiced (${CURRENCY})`, value: (r) => r.invoiced },
          { label: `Collected (${CURRENCY})`, value: (r) => r.collected },
        ],
      };
  }
};

/* ---------------- Page ---------------- */
const Reports = () => {
  const chart = useChartTheme();
  const [tab, setTab] = useState("customers");
  const [reports, setReports] = useState({});
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (reports[tab] || errors[tab]) return;

    let cancelled = false;
    getReport(tab)
      .then((res) => {
        if (!cancelled) setReports((prev) => ({ ...prev, [tab]: res.data.data }));
      })
      .catch((err) => {
        if (cancelled) return;
        setErrors((prev) => ({ ...prev, [tab]: true }));
        toast.error(err.response?.data?.message || "Failed to load the report");
      });

    return () => {
      cancelled = true;
    };
  }, [tab, reports, errors]);

  const data = reports[tab];
  const failed = errors[tab];

  const refresh = () => {
    setReports((prev) => {
      const next = { ...prev };
      delete next[tab];
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[tab];
      return next;
    });
  };

  const handleExport = () => {
    const cfg = exportConfig(tab, data);
    if (!cfg.rows.length) {
      toast.error("There is nothing to export yet");
      return;
    }
    downloadCsv(`${cfg.name}-${toDateInput(new Date())}.csv`, cfg.columns, cfg.rows);
    toast.success("CSV downloaded");
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Customers, services, staff and finance figures. Export any report as a CSV file.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={refresh} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            onClick={handleExport}
            disabled={!data}
            className="gap-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="mt-8 flex gap-6 overflow-x-auto border-b border-slate-200">
        {TABS.map((t) => (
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
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {!data && !failed && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-100" />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
          </div>
        )}

        {failed && (
          <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="font-medium text-slate-900">This report could not be loaded</p>
            <p className="mt-1 text-sm text-slate-500">Check that the server is running, then try again.</p>
            <Button className="mt-4" onClick={refresh}>
              Try again
            </Button>
          </div>
        )}

        {data && tab === "customers" && <CustomersView data={data} chart={chart} />}
        {data && tab === "services" && <ServicesView data={data} />}
        {data && tab === "staff" && <StaffView data={data} />}
        {data && tab === "finance" && <FinanceView data={data} chart={chart} />}
      </div>
    </div>
  );
};

export default Reports;