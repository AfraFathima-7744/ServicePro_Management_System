import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import RequestStatusBadge from "../../components/customer/RequestStatusBadge";
import { getMyRequests } from "../../services/requestService";
import { isVisibleCustomerRequest } from "../../utils/requestStatus";
import { formatDate } from "../../utils/format";
import {
  FileText,
  Plus,
  Calendar,
  Clock,
  ArrowRight,
  Search,
  Pencil,
  Lock,
} from "lucide-react";

const Requests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getMyRequests();
        const visibleRequests = (data.requests || []).filter(
          isVisibleCustomerRequest
        );
        setRequests(visibleRequests);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load requests.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            My Service Requests
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Track and manage your submitted service inquiries and dispatch status.
          </p>
        </div>

        <button
          onClick={() => navigate("/customer/requests/new")}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>New Request</span>
        </button>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Empty State with Vector Accent */}
      {!loading && !error && requests.length === 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <FileText size={32} />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
            No Service Requests Yet
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Need home repairs or routine maintenance? Browse our verified catalog
            and submit a request to receive an itemized quotation.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Search size={14} />
              <span>Browse Services</span>
            </Link>
            <Link
              to="/customer/requests/new"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Plus size={14} />
              <span>Submit Request</span>
            </Link>
          </div>
        </div>
      )}

      {/* Requests List */}
      {!loading && requests.length > 0 && (
        <div className="space-y-4">
          {requests.map((request) => (
            <div
              key={request._id}
              className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-slate-950/80"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                      ID: {request.requestId || request._id?.slice(-8)}
                    </span>
                    <RequestStatusBadge status={request.status} />
                    {!request.canEdit && request.hasAdminAction && (
                      <span
                        title={request.editLockReason}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      >
                        <Lock size={11} />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>

                  <h2 className="text-base font-bold text-slate-900 dark:text-white transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {request.service?.name || "Standard Service"}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span className="flex items-center gap-1.5">
                      <Calendar size={13} className="text-blue-500 dark:text-blue-400" />
                      Preferred: {formatDate(request.preferredDate)}
                    </span>
                    {request.preferredTime && (
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-blue-500 dark:text-blue-400" />
                        {request.preferredTime}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {request.canEdit && (
                    <button
                      onClick={() => navigate(`/customer/requests/${request._id}/edit`)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 shadow-sm transition hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/60"
                    >
                      <Pencil size={13} />
                      <span>Edit</span>
                    </button>
                  )}
                  <button
                    onClick={() => navigate(`/customer/requests/${request._id}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-blue-400"
                  >
                    <span>View Details</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Requests;
