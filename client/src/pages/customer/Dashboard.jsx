import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyRequests } from "../../services/requestService";
import { getMyQuotations } from "../../services/quotationService";
import { getMyBookings } from "../../services/bookingService";
import { getMyInvoices } from "../../services/invoiceService";
import { useAuth } from "../../hooks/useAuth";
import { normalizeInvoiceStatus } from "../../utils/format";
import { normalizeBookingStatus } from "../../utils/bookingStatus";
import { isVisibleCustomerRequest } from "../../utils/requestStatus";
import { isVisibleCustomerQuotation } from "../../utils/quotationStatus";
import {
  FileText,
  FileCheck2,
  CalendarDays,
  ReceiptText,
  ArrowRight,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    requests: 0,
    quotations: 0,
    bookings: 0,
    unpaid: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [requests, quotations, bookings, invoices] = await Promise.all([
        getMyRequests(),
        getMyQuotations(),
        getMyBookings(),
        getMyInvoices(),
      ]);

      const activeRequests = (requests.requests || []).filter(
        isVisibleCustomerRequest
      );

      const activeQuotations = (quotations.quotations || []).filter(
        isVisibleCustomerQuotation
      );

      const activeBookings = (bookings.bookings || []).filter(
        (b) => !["completed", "cancelled"].includes(normalizeBookingStatus(b.status))
      );

      const unpaid = (invoices.invoices || []).filter(
        (invoice) =>
          normalizeInvoiceStatus(invoice.status, invoice.paymentStatus) !==
          "Paid"
      ).length;

      setStats({
        requests: activeRequests.length,
        quotations: activeQuotations.length,
        bookings: activeBookings.length,
        unpaid,
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load dashboard summary."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  const cards = [
    {
      label: "My Service Requests",
      value: stats.requests,
      to: "/customer/requests",
      icon: FileText,
      color: "from-blue-600 to-cyan-500",
      badgeColor: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
      description: "Submitted service inquiries",
    },
    {
      label: "Quotations",
      value: stats.quotations,
      to: "/customer/quotations",
      icon: FileCheck2,
      color: "from-indigo-600 to-purple-500",
      badgeColor: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
      description: "Awaiting approval or active",
    },
    {
      label: "Active Bookings",
      value: stats.bookings,
      to: "/customer/bookings",
      icon: CalendarDays,
      color: "from-emerald-600 to-teal-500",
      badgeColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
      description: "Scheduled technician visits",
    },
    {
      label: "Pending Invoices",
      value: stats.unpaid,
      to: "/customer/invoices",
      icon: ReceiptText,
      color: "from-amber-500 to-orange-500",
      badgeColor: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400",
      description: "Unpaid / pending payments",
    },
  ];

  return (
    <div className="space-y-8 font-sans">
      {/* Welcome Banner with Modern Vector Gradient */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 sm:p-8 text-white shadow-xl dark:border dark:border-slate-800">
        <div className="pointer-events-none absolute inset-0 -z-0">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute bottom-0 right-1/3 h-48 w-48 rounded-full bg-cyan-500/15 blur-2xl" />

          {/* Decorative Vector Mesh */}
          <svg
            className="absolute right-4 top-4 h-48 w-48 text-white/5"
            viewBox="0 0 200 200"
            fill="none"
          >
            <circle cx="100" cy="100" r="80" stroke="currentColor" strokeWidth="2" />
            <circle cx="100" cy="100" r="50" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl text-white">
              Welcome back{user?.firstName ? `, ${user.firstName}` : ""}!
            </h1>

            <p className="mt-2 max-w-xl text-sm text-slate-300 leading-relaxed">
              Track your service requests, review instant quotations, and manage
              technician appointments with real-time status updates.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/customer/requests/new"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-700 hover:shadow-lg"
            >
              <PlusCircle size={16} />
              <span>New Service Request</span>
            </Link>

            <Link
              to="/customer/invoices"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <ReceiptText size={16} />
              <span>Invoices</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Account Overview
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Live synchronization
          </span>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <span>{error}</span>
            <button
              type="button"
              onClick={load}
              className="self-start sm:self-auto rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-slate-950/80"
                >
                  <div className="flex items-start justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {card.label}
                    </span>

                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr ${card.color} text-white shadow-md group-hover:scale-105 transition-transform`}
                    >
                      <Icon size={20} />
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="text-3xl font-black text-slate-900 dark:text-white font-heading">
                      {card.value}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                    <span>Manage</span>
                    <ArrowRight
                      size={13}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Service Dispatch Banner */}
      <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-cyan-50 to-white p-6 shadow-sm dark:border-slate-800 dark:bg-gradient-to-r dark:from-slate-900 dark:via-slate-800/80 dark:to-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-500/25 shrink-0">
              <ShieldCheck size={26} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Need Fast Repairs or Property Maintenance?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                Browse our verified catalog of electrical diagnostics, plumbing
                repairs, HVAC servicing, and eco sanitization packages with
                upfront fixed pricing from our live catalog.
              </p>
            </div>
          </div>

          <Link
            to="/services"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 shrink-0 self-start sm:self-auto"
          >
            <span>Browse Catalog</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
