import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Search, Star } from "lucide-react";
import Button from "../../components/ui/Button";
import StatCard from "../../components/admin/StatCard";
import {
  getAdminReviews,
  setReviewFeatured,
  setReviewStatus,
} from "../../services/reviewAdminService";
import { formatDate } from "../../utils/adminHelpers";

const MAX_FEATURED = 6;

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

const BADGE = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

const inputClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const fullName = (u) => (u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : "");

const initials = (name) =>
  (name || "?")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const Stars = ({ value }) => (
  <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <Star
        key={n}
        className={`h-4 w-4 ${n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
      />
    ))}
  </span>
);

const Chip = ({ children }) => (
  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{children}</span>
);

const Reviews = () => {
  const [tab, setTab] = useState("pending");
  const [stars, setStars] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState({
    items: [],
    summary: { pending: 0, approved: 0, rejected: 0, averageRating: 0, featured: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminReviews({ status: tab, rating: stars || undefined });
      setData({ items: res.data.data, summary: res.data.summary });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }, [tab, stars]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (id, action, success) => {
    setBusyId(id);
    try {
      await action();
      toast.success(success);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "That did not work");
    } finally {
      setBusyId(null);
    }
  };

  const approve = (r) => run(r._id, () => setReviewStatus(r._id, "approved"), "Review approved");
  const backToPending = (r) =>
    run(r._id, () => setReviewStatus(r._id, "pending"), "Moved back to pending");
  const toggleFeature = (r) =>
    run(
      r._id,
      () => setReviewFeatured(r._id, !r.featured),
      r.featured ? "Removed from the website showcase" : "Featured on the website"
    );

  const confirmReject = async () => {
    const target = rejecting;
    const text = note.trim();
    setRejecting(null);
    setNote("");
    await run(target._id, () => setReviewStatus(target._id, "rejected", text), "Review rejected");
  };

  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return data.items;
    return data.items.filter((r) =>
      [fullName(r.customer), r.customer?.email, r.service?.name, fullName(r.employee), r.booking?.bookingId, r.comment]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [data.items, query]);

  const { summary } = data;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-slate-900">Customer reviews</h1>
      <p className="mt-1 text-sm text-slate-500">
        Approve what customers wrote, and choose which reviews appear on the website.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Waiting for approval" value={summary.pending} />
        <StatCard label="Approved" value={summary.approved} />
        <StatCard
          label="Average rating"
          value={summary.averageRating ? `${summary.averageRating} / 5` : "—"}
        />
        <StatCard label="On the website" value={`${summary.featured} of ${MAX_FEATURED}`} />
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
            {t.label} ({summary[t.key]})
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer, service, employee, booking or text"
            className={`${inputClass} w-full pl-9`}
          />
        </div>
        <select value={stars} onChange={(e) => setStars(e.target.value)} className={inputClass}>
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? "star" : "stars"}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 space-y-4">
        {loading && <div className="h-28 animate-pulse rounded-xl bg-slate-100" />}

        {!loading && shown.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            {tab === "pending" ? "No reviews are waiting for approval." : "Nothing here yet."}
          </div>
        )}

        {!loading &&
          shown.map((r) => {
            const status = String(r.status).toLowerCase();
            const name = fullName(r.customer) || "Customer";
            const busy = busyId === r._id;

            return (
              <article key={r._id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">
                      {initials(name)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{name}</p>
                      <p className="text-xs text-slate-400">{r.customer?.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${BADGE[status] || ""}`}>
                      {status}
                    </span>
                    <p className="mt-1 text-xs text-slate-400">{formatDate(r.createdAt)}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Stars value={r.rating} />
                  {r.service?.name && <Chip>{r.service.name}</Chip>}
                  {r.employee && <Chip>Employee: {fullName(r.employee)}</Chip>}
                  {r.booking?.bookingId && <Chip>{r.booking.bookingId}</Chip>}
                  {r.featured && (
                    <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                      On the website
                    </span>
                  )}
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">{r.comment}</p>

                {status === "rejected" && r.moderationNote && (
                  <p className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                    Note: {r.moderationNote}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {status === "pending" && (
                    <>
                      <Button className="px-4 py-1.5" disabled={busy} onClick={() => approve(r)}>
                        Approve
                      </Button>
                      <Button variant="outline" className="px-4 py-1.5" disabled={busy} onClick={() => setRejecting(r)}>
                        Reject
                      </Button>
                    </>
                  )}
                  {status === "approved" && (
                    <>
                      <Button className="px-4 py-1.5" disabled={busy} onClick={() => toggleFeature(r)}>
                        {r.featured ? "Remove from website" : "Feature on website"}
                      </Button>
                      <Button variant="outline" className="px-4 py-1.5" disabled={busy} onClick={() => setRejecting(r)}>
                        Reject
                      </Button>
                    </>
                  )}
                  {status === "rejected" && (
                    <>
                      <Button className="px-4 py-1.5" disabled={busy} onClick={() => approve(r)}>
                        Approve
                      </Button>
                      <Button variant="outline" className="px-4 py-1.5" disabled={busy} onClick={() => backToPending(r)}>
                        Back to pending
                      </Button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
      </div>

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Reject this review?</h3>
            <p className="mt-1 text-sm text-slate-500">
              It will not appear on the website. You can add a note for your own records.
            </p>
            <textarea
              rows={3}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional, for example: contains personal details."
              className={`${inputClass} mt-4 w-full`}
            />
            <div className="mt-6 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setRejecting(null);
                  setNote("");
                }}
              >
                Cancel
              </Button>
              <Button onClick={confirmReject}>Reject review</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reviews;