import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Eye, Search } from "lucide-react";
import Button from "../../components/ui/Button";
import StatCard from "../../components/admin/StatCard";
import RequestStatusBadge from "../../components/admin/RequestStatusBadge";
import RequestDetailDrawer from "../../components/admin/RequestDetailDrawer";
import { getRequests } from "../../services/requestReviewService";
import { REQUEST_STATUS, formatDate, requestLabel } from "../../utils/adminHelpers";

const tabs = [
  { key: "all", label: "All" },
  ...Object.keys(REQUEST_STATUS).map((key) => ({ key, label: REQUEST_STATUS[key].label })),
];

const RequestReview = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await getRequests();
      setRequests(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const map = { all: requests.length };
    Object.keys(REQUEST_STATUS).forEach((s) => {
      map[s] = requests.filter((r) => r.status === s).length;
    });
    return map;
  }, [requests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      const matchesTab = tab === "all" || r.status === tab;
      const haystack = [
        requestLabel(r),
        r.customer?.firstName,
        r.customer?.lastName,
        r.customer?.email,
        r.service?.name,
        r.address,
      ]
        .join(" ")
        .toLowerCase();
      return matchesTab && (!q || haystack.includes(q));
    });
  }, [requests, tab, search]);

  const selected = requests.find((r) => r._id === selectedId) || null;

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Request Review</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review incoming service requests from customers and decide what happens next.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total requests" value={counts.all} />
        <StatCard label="Awaiting review" value={counts.submitted} />
        <StatCard label="Under review" value={counts.under_review} />
        <StatCard label="Cancelled" value={counts.cancelled} />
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
          placeholder="Search by request ID, customer, service or address..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Request</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Preferred</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Submitted</th>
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
                  <p className="font-medium text-slate-900">No requests found</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {requests.length === 0
                      ? "Requests will appear here as soon as customers submit them."
                      : "Try changing your search or the status tab."}
                  </p>
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((r) => (
                <tr
                  key={r._id}
                  onClick={() => setSelectedId(r._id)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className="px-4 py-3 font-semibold text-slate-900">{requestLabel(r)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">
                      {r.customer
                        ? `${r.customer.firstName} ${r.customer.lastName}`
                        : "Deleted user"}
                    </p>
                    <p className="text-xs text-slate-400">{r.customer?.email || "—"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-800">{r.service?.name || "Deleted service"}</p>
                    {r.service && (
                      <p className="text-xs text-slate-400">
                        From {Number(r.service.basePrice).toLocaleString()}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-700">{formatDate(r.preferredDate)}</p>
                    <p className="text-xs text-slate-400">{r.preferredTime}</p>
                  </td>
                  <td className="px-4 py-3">
                    <RequestStatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(r.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <Button
                        variant="outline"
                        className="gap-1.5 px-3 py-1.5"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(r._id);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Review
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <RequestDetailDrawer
          key={selected._id}
          request={selected}
          onClose={() => setSelectedId(null)}
          onChanged={load}
        />
      )}
    </div>
  );
};

export default RequestReview;