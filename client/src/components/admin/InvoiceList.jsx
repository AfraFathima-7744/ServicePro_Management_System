import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Eye, Search, Wallet } from "lucide-react";
import Button from "../../components/ui/Button";
import StatCard from "../../components/admin/StatCard";
import InvoiceStatusBadge from "../../components/admin/InvoiceStatusBadge";
import InvoiceDetailDrawer from "../../components/admin/InvoiceDetailDrawer";
import RecordPaymentModal from "../../components/admin/RecordPaymentModal";
import { getInvoices } from "../../services/invoiceAdminService";
import {
  CURRENCY,
  customerName,
  formatAmount,
  formatDate,
  invoiceRequest,
  isOverdue,
} from "../../utils/adminHelpers";

const tabs = [
  { key: "all", label: "All" },
  { key: "Unpaid", label: "Unpaid" },
  { key: "Partially Paid", label: "Partially paid" },
  { key: "Paid", label: "Paid" },
  { key: "overdue", label: "Overdue" },
];

const InvoiceList = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [payFor, setPayFor] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await getInvoices();
      setInvoices(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load invoices");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      all: invoices.length,
      Unpaid: invoices.filter((i) => i.status === "Unpaid").length,
      "Partially Paid": invoices.filter((i) => i.status === "Partially Paid").length,
      Paid: invoices.filter((i) => i.status === "Paid").length,
      overdue: invoices.filter(isOverdue).length,
    }),
    [invoices]
  );

  const totals = useMemo(
    () => ({
      invoiced: invoices.reduce((s, i) => s + i.total, 0),
      collected: invoices.reduce((s, i) => s + i.amountPaid, 0),
      outstanding: invoices.reduce((s, i) => s + i.balance, 0),
    }),
    [invoices]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchesTab =
        tab === "all" ||
        (tab === "overdue" ? isOverdue(inv) : inv.status === tab);
      const request = invoiceRequest(inv);
      const haystack = [
        inv.invoiceNo,
        inv.booking?.bookingId,
        customerName(request),
        request?.customer?.email,
        request?.service?.name,
      ]
        .join(" ")
        .toLowerCase();
      return matchesTab && (!q || haystack.includes(q));
    });
  }, [invoices, tab, search]);

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
        <p className="mt-1 text-sm text-slate-500">
          Invoices are created automatically when a job is completed. Record payments here as they
          arrive.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={`Invoiced (${CURRENCY})`} value={formatAmount(totals.invoiced)} />
        <StatCard label={`Collected (${CURRENCY})`} value={formatAmount(totals.collected)} />
        <StatCard label={`Outstanding (${CURRENCY})`} value={formatAmount(totals.outstanding)} />
        <StatCard label="Overdue invoices" value={counts.overdue} />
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

      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by invoice number, booking, customer or service..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Customer / Service</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Paid</th>
              <th className="px-4 py-3 text-right">Balance</th>
              <th className="px-4 py-3">Due</th>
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
                  <p className="font-medium text-slate-900">No invoices found</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {invoices.length === 0
                      ? "Invoices appear here once an employee completes a job."
                      : "Try changing your search or the status tab."}
                  </p>
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((inv) => {
                const request = invoiceRequest(inv);
                return (
                  <tr
                    key={inv._id}
                    onClick={() => setSelectedId(inv._id)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{inv.invoiceNo}</p>
                      <p className="text-xs text-slate-400">{inv.booking?.bookingId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{customerName(request)}</p>
                      <p className="text-xs text-slate-400">
                        {request?.service?.name || "Deleted service"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-800">{formatAmount(inv.total)}</td>
                    <td className="px-4 py-3 text-right text-green-700">
                      {formatAmount(inv.amountPaid)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-semibold ${
                        inv.balance > 0 ? "text-red-600" : "text-slate-400"
                      }`}
                    >
                      {formatAmount(inv.balance)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(inv.dueDate)}</td>
                    <td className="px-4 py-3">
                      <InvoiceStatusBadge invoice={inv} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          className="gap-1.5 px-3 py-1.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(inv._id);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                        {inv.balance > 0 && (
                          <Button
                            className="gap-1.5 px-3 py-1.5"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPayFor(inv);
                            }}
                          >
                            <Wallet className="h-3.5 w-3.5" />
                            Pay
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {selectedId && (
        <InvoiceDetailDrawer
          key={selectedId}
          invoiceId={selectedId}
          onClose={() => setSelectedId(null)}
          onChanged={load}
        />
      )}

      {payFor && (
        <RecordPaymentModal
          invoice={payFor}
          onClose={() => setPayFor(null)}
          onDone={() => {
            setPayFor(null);
            load();
          }}
        />
      )}
    </div>
  );
};

export default InvoiceList;