import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Eye, Pencil, Plus, Search } from "lucide-react";
import Button from "../../components/ui/Button";
import StatCard from "../../components/admin/StatCard";
import QuoteStatusBadge from "../../components/admin/QuoteStatusBadge";
import QuotationDetailDrawer from "../../components/admin/QuotationDetailDrawer";
import { getQuotations } from "../../services/adminQuotationService";
import { getRequests } from "../../services/requestReviewService";
import {
  QUOTE_STATUS,
  calcTotals,
  customerName,
  formatDate,
  money,
} from "../../utils/adminHelpers";

const tabs = [
  { key: "all", label: "All" },
  ...Object.keys(QUOTE_STATUS).map((key) => ({ key, label: key })),
];

const QuotationList = () => {
  const navigate = useNavigate();
  const [quotes, setQuotes] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [qRes, rRes] = await Promise.all([getQuotations(), getRequests()]);
      setQuotes(qRes.data.data);
      setRequests(rRes.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load quotations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const requestMap = useMemo(
    () => Object.fromEntries(requests.map((r) => [r._id, r])),
    [requests]
  );

  const counts = useMemo(() => {
    const map = { all: quotes.length };
    Object.keys(QUOTE_STATUS).forEach((s) => {
      map[s] = quotes.filter((q) => q.status === s).length;
    });
    return map;
  }, [quotes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quotes.filter((quote) => {
      const matchesTab = tab === "all" || quote.status === tab;
      const request = requestMap[quote.request];
      const haystack = [
        quote.quoteId,
        customerName(request),
        request?.customer?.email,
        request?.service?.name,
      ]
        .join(" ")
        .toLowerCase();
      return matchesTab && (!q || haystack.includes(q));
    });
  }, [quotes, requestMap, tab, search]);

  const selected = quotes.find((q) => q._id === selectedId) || null;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quotations</h1>
          <p className="mt-1 text-sm text-slate-500">
            Price customer requests and track every quotation you have sent.
          </p>
        </div>
        <Button onClick={() => navigate("/admin/quotations/new")} className="gap-2">
          <Plus className="h-4 w-4" />
          New quotation
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total quotations" value={counts.all} />
        <StatCard label="Drafts" value={counts.Draft} />
        <StatCard label="Awaiting customer" value={counts.Sent} />
        <StatCard label="Accepted" value={counts.Accepted} />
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
          placeholder="Search by quotation ID, customer or service..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Quotation</th>
              <th className="px-4 py-3">Customer / Service</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Valid until</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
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
                  <p className="font-medium text-slate-900">No quotations found</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {quotes.length === 0
                      ? "Start reviewing a request, then create its quotation."
                      : "Try changing your search or the status tab."}
                  </p>
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((q) => {
                const request = requestMap[q.request];
                const overdue =
                  (q.status === "Draft" || q.status === "Sent") &&
                  new Date(q.validUntil) < new Date();

                return (
                  <tr
                    key={q._id}
                    onClick={() => setSelectedId(q._id)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900">{q.quoteId}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{customerName(request)}</p>
                      <p className="text-xs text-slate-400">
                        {request?.service?.name || "Deleted service"}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {money(calcTotals(q).total)}
                    </td>
                    <td className={`px-4 py-3 ${overdue ? "font-semibold text-red-600" : "text-slate-600"}`}>
                      {formatDate(q.validUntil)}
                    </td>
                    <td className="px-4 py-3">
                      <QuoteStatusBadge status={q.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(q.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          className="gap-1.5 px-3 py-1.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(q._id);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                        {q.status === "Draft" && (
                          <Button
                            className="gap-1.5 px-3 py-1.5"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/admin/quotations/${q._id}/edit`);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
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

      {selected && (
        <QuotationDetailDrawer
          key={selected._id}
          quotation={selected}
          request={requestMap[selected.request]}
          onClose={() => setSelectedId(null)}
          onChanged={load}
        />
      )}
    </div>
  );
};

export default QuotationList;