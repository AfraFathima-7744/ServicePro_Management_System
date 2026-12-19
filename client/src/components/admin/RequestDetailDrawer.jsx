import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, Clock, Mail, MapPin, Phone, X } from "lucide-react";
import Button from "../ui/Button";
import RequestStatusBadge from "./RequestStatusBadge";
import { updateRequestStatus } from "../../services/requestReviewService";
import {
  REQUEST_STATUS,
  REQUEST_STEPS,
  formatDate,
  imageSrc,
  requestLabel,
} from "../../utils/adminHelpers";

const Section = ({ title, children }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
    <div className="mt-2">{children}</div>
  </div>
);

const RequestDetailDrawer = ({ request, onClose, onChanged }) => {
  const navigate = useNavigate();

  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const { customer, service, status } = request;
  const stepIndex = REQUEST_STEPS.indexOf(status);
  const canStartReview = status === "submitted";
  const canCancel = status === "submitted" || status === "under_review";
  const images = request.images || [];

  const changeStatus = async (nextStatus, extra = {}) => {
    setBusy(true);
    try {
      await updateRequestStatus(request._id, { status: nextStatus, ...extra });
      toast.success(
        nextStatus === "cancelled" ? "Request cancelled" : "Request moved to Under review"
      );
      setCancelling(false);
      setReason("");
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update request");
    } finally {
      setBusy(false);
    }
  };

  const confirmCancel = () => {
    if (reason.trim().length < 5) {
      toast.error("Please enter a cancellation reason (at least 5 characters)");
      return;
    }
    changeStatus("cancelled", { cancellationReason: reason.trim() });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Service request
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">{requestLabel(request)}</h2>
            <div className="mt-2">
              <RequestStatusBadge status={status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {status === "cancelled" ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm font-semibold text-red-700">This request was cancelled</p>
              <p className="mt-1 text-sm text-red-600">
                {request.cancellationReason || "No reason recorded."}
              </p>
            </div>
          ) : (
            <div>
              <div className="flex gap-1">
                {REQUEST_STEPS.map((s, i) => (
                  <div
                    key={s}
                    className={`h-1.5 flex-1 rounded-full ${
                      i <= stepIndex ? "bg-blue-600" : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Step {stepIndex + 1} of {REQUEST_STEPS.length} ·{" "}
                {REQUEST_STATUS[status]?.label}
              </p>
            </div>
          )}

          <Section title="Customer">
            {customer ? (
              <div className="space-y-1.5 text-sm">
                <p className="font-semibold text-slate-900">
                  {customer.firstName} {customer.lastName}
                </p>
                <a
                  href={`mailto:${customer.email}`}
                  className="flex items-center gap-2 text-slate-600 hover:text-blue-600"
                >
                  <Mail className="h-4 w-4 text-slate-400" />
                  {customer.email}
                </a>
                {customer.phone && (
                  <a
                    href={`tel:${customer.phone}`}
                    className="flex items-center gap-2 text-slate-600 hover:text-blue-600"
                  >
                    <Phone className="h-4 w-4 text-slate-400" />
                    {customer.phone}
                  </a>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-400">Customer account no longer exists</p>
            )}
          </Section>

          <Section title="Requested service">
            {service ? (
              <div className="text-sm">
                <p className="font-semibold text-slate-900">{service.name}</p>
                <p className="mt-0.5 text-slate-500">
                  From {Number(service.basePrice).toLocaleString()} · about {service.durationHrs} hrs
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-400">Service no longer exists</p>
            )}
          </Section>

          <Section title="Preferred schedule">
            <div className="space-y-1.5 text-sm text-slate-700">
              <p className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-slate-400" />
                {formatDate(request.preferredDate)}
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                {request.preferredTime}
              </p>
            </div>
          </Section>

          <Section title="Service address">
            <p className="flex items-start gap-2 text-sm text-slate-700">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              {request.address}
            </p>
          </Section>

          <Section title="Description">
            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
              {request.description}
            </p>
          </Section>

          <Section title={`Photos (${images.length})`}>
            {images.length === 0 ? (
              <p className="text-sm text-slate-400">The customer did not upload any photos.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {images.map((img, i) => (
                  <a
                    key={`${img}-${i}`}
                    href={imageSrc(img)}
                    target="_blank"
                    rel="noreferrer"
                    className="block aspect-square overflow-hidden rounded-lg bg-slate-100"
                  >
                    <img
                      src={imageSrc(img)}
                      alt={`Request photo ${i + 1}`}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </a>
                ))}
              </div>
            )}
          </Section>

          <p className="text-xs text-slate-400">Submitted on {formatDate(request.createdAt)}</p>
        </div>

        <div className="border-t border-slate-100 p-5">
          {cancelling ? (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700">
                Why is this request being cancelled?
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={300}
                autoFocus
                placeholder="e.g. Service not available in this area"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
              />
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setCancelling(false);
                    setReason("");
                  }}
                >
                  Keep request
                </Button>
                <Button
                  variant="danger"
                  className="flex-1 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={busy}
                  onClick={confirmCancel}
                >
                  {busy ? "Cancelling..." : "Confirm cancellation"}
                </Button>
              </div>
            </div>
          ) : canCancel ? (
                        <div className="flex gap-3">
              {canStartReview && (
                <Button
                  className="flex-1 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={busy}
                  onClick={() => changeStatus("under_review")}
                >
                  {busy ? "Updating..." : "Start review"}
                </Button>
              )}
              {status === "under_review" && (
                <Button
                  className="flex-1"
                  onClick={() => navigate(`/admin/quotations/new?request=${request._id}`)}
                >
                  Create quotation
                </Button>
              )}
              <Button variant="danger" onClick={() => setCancelling(true)}>
                Cancel request
              </Button>
            </div>
            
          ) : (
            <p className="text-sm text-slate-500">
              {status === "cancelled"
                ? "No further actions available."
                : "This request is now handled through quotations and bookings."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default RequestDetailDrawer;