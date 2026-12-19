import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Bell, Check, ChevronRight, RefreshCw } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import {
  Area,
  AreaChart,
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
import { useAuth } from "../../context/AuthContext";
import { getDashboard } from "../../services/adminReportService";
import { BOOKING_STATUS, CURRENCY, formatAmount, money } from "../../utils/adminHelpers";

const STATUS_COLORS = {
  Pending: "#94A3B8",
  Confirmed: "#2563EB",
  Assigned: "#7C3AED",
  "In Progress": "#F97316",
  Completed: "#16A34A",
  Cancelled: "#DC2626",
};

const monthLabel = (key) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString("en-GB", { month: "short" });

const compact = (n) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

const ChartCard = ({ title, subtitle, empty, className = "", children }) => (
  <div className={`rounded-xl border border-slate-200 bg-white p-5 ${className}`}>
    <h2 className="text-base font-bold text-slate-900">{title}</h2>
    {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
    <div className="mt-4 h-64">
      {empty ? (
        <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400">
          No data yet
        </div>
      ) : (
        children
      )}
    </div>
  </div>
);

const AdminDashboard = () => {
  const { user } = useAuth();
    const { isDark } = useTheme();
  const grid = isDark ? "#2A3A52" : "#E2E8F0";
  const axis = {
    tickLine: false,
    axisLine: false,
    tick: { fill: isDark ? "#94A3B8" : "#64748B", fontSize: 12 },
  };
  const tipStyle = {
    background: isDark ? "#1B2740" : "#FFFFFF",
    border: `1px solid ${isDark ? "#2A3A52" : "#E2E8F0"}`,
    borderRadius: 8,
    color: isDark ? "#F1F5F9" : "#0F172A",
  };
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await getDashboard();
      setData(res.data.data);
      setFailed(false);
    } catch (err) {
      setFailed(true);
      toast.error(err.response?.data?.message || "Failed to load the dashboard");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!data && failed) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="font-medium text-slate-900">The dashboard could not be loaded</p>
        <p className="mt-1 text-sm text-slate-500">Check that the server is running, then try again.</p>
        <Button className="mt-4" onClick={() => load(true)}>
          Try again
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-8 w-56 animate-pulse rounded bg-slate-100" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  const { kpis, requestsByMonth, revenueByMonth, topServices, bookingStatus } = data;

  const revenueData = revenueByMonth.map((m) => ({
    name: monthLabel(m.month),
    invoiced: m.invoiced,
    collected: m.collected,
  }));
  const requestsData = requestsByMonth.map((m) => ({
    name: monthLabel(m.month),
    requests: m.requests,
  }));
  const bookingData = bookingStatus.map((b) => ({
    ...b,
    label: BOOKING_STATUS[b.status]?.label || b.status,
  }));

  const attention = [
        {
      label: "Jobs declined by an employee",
      count: kpis.declinedJobs || 0,
      to: "/admin/bookings",
    },
    { label: "Requests awaiting review", count: kpis.awaitingReview, to: "/admin/requests" },
    { label: "Draft quotations to send", count: kpis.draftQuotations, to: "/admin/quotations" },
    { label: "Bookings to schedule", count: kpis.needsScheduling, to: "/admin/bookings" },
    { label: "Bookings to assign to an employee", count: kpis.awaitingAssignment, to: "/admin/bookings" },
    {
      label: `Overdue invoices (${money(kpis.overdueAmount)})`,
      count: kpis.overdueCount,
      to: "/admin/invoices",
    },
        { label: "Reviews waiting for approval", count: kpis.pendingReviews || 0, to: "/admin/reviews" },
  ].filter((a) => a.count > 0);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back, {user?.firstName}. Here is how the business is doing.
          </p>
        </div>
        <Button variant="outline" onClick={() => load(true)} className="gap-2 self-start sm:self-auto">
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open requests" value={kpis.openRequests} />
        <StatCard label="Active bookings" value={kpis.activeBookings} />
        <StatCard label={`Collected (${CURRENCY})`} value={formatAmount(kpis.collected)} />
        <StatCard label={`Outstanding (${CURRENCY})`} value={formatAmount(kpis.outstanding)} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Customers" value={kpis.totalCustomers} />
        <StatCard label="Completed jobs" value={kpis.completedBookings} />
        <StatCard label="Overdue invoices" value={kpis.overdueCount} />
        <StatCard label="Collection rate" value={`${kpis.collectionRate}%`} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Bell className="h-4 w-4 text-blue-600" />
            Needs your attention
          </h2>
          {attention.length === 0 ? (
            <div className="mt-4 flex items-center gap-3 rounded-lg bg-green-50 p-4 text-sm text-green-700">
              <Check className="h-5 w-5" />
              Everything is up to date.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {attention.map((a) => (
                <li key={a.label}>
                  <Link
                    to={a.to}
                    className="flex items-center justify-between gap-3 py-3 text-sm text-slate-700 hover:text-blue-600"
                  >
                    <span>{a.label}</span>
                    <span className="flex items-center gap-1">
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">
                        {a.count}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <ChartCard
          className="lg:col-span-2"
          title="Revenue"
          subtitle={`Invoiced versus collected, last 6 months (${CURRENCY})`}
          empty={revenueData.every((d) => !d.invoiced && !d.collected)}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={grid} />
              <XAxis dataKey="name" {...axis} />
              <YAxis tickFormatter={compact} width={48} {...axis} />
              <Tooltip formatter={(v) => money(v)} contentStyle={tipStyle} />
              <Legend iconType="circle" />
              <Bar dataKey="invoiced" name="Invoiced" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="collected" name="Collected" fill="#16A34A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard
          title="Requests per month"
          subtitle="New service requests, last 6 months"
          empty={requestsData.every((d) => !d.requests)}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={requestsData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="requestsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={grid} />
              <XAxis dataKey="name" {...axis} />
              <YAxis allowDecimals={false} width={32} {...axis} />
              <Tooltip contentStyle={tipStyle} />
              <Area
                type="monotone"
                dataKey="requests"
                name="Requests"
                stroke="#7C3AED"
                strokeWidth={2}
                fill="url(#requestsFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Bookings by status" subtitle="All bookings" empty={bookingData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={bookingData}
                dataKey="count"
                nameKey="label"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={2}
              >
                {bookingData.map((d) => (
                  <Cell key={d.status} fill={STATUS_COLORS[d.status] || "#94A3B8"} />
                ))}
              </Pie>
              <Tooltip />
              <Legend iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top services" subtitle="Requests and completed jobs" empty={topServices.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topServices} layout="vertical" margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={grid} />
              <XAxis type="number" allowDecimals={false} {...axis} />
              <YAxis type="category" dataKey="name" width={96} {...axis} />
              <Tooltip />
              <Legend iconType="circle" />
              <Bar dataKey="requests" name="Requests" fill="#2563EB" radius={[0, 4, 4, 0]} />
              <Bar dataKey="completed" name="Completed" fill="#16A34A" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
};

export default AdminDashboard;