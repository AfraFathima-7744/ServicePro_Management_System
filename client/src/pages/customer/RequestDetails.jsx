import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import ConfirmModal from "../../components/common/ConfirmModal";
import RequestStatusBadge from "../../components/customer/RequestStatusBadge";
import EditRequestForm from "../../components/customer/EditRequestForm";
import { cancelRequest, getRequestById } from "../../services/requestService";
import { formatDate, getUploadUrl } from "../../utils/format";
import { getStatusLabel } from "../../utils/requestStatus";
import { Camera, ExternalLink, Eye, Lock, Pencil, X } from "lucide-react";

const RequestDetails = ({ defaultEditing = false }) => {
  const { requestId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePhoto, setActivePhoto] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [checkingEdit, setCheckingEdit] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const handledInitialEditRef = useRef(false);

  const wantsEditInitially = defaultEditing || searchParams.get("edit") === "true";

  const refreshRequest = async () => {
    const data = await getRequestById(requestId);
    setRequest(data.request);
    return data.request;
  };

  const loadRequest = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getRequestById(requestId);
      const loaded = data.request;
      setRequest(loaded);

      if (wantsEditInitially && !handledInitialEditRef.current) {
        handledInitialEditRef.current = true;
        if (loaded?.canEdit) {
          setIsEditing(true);
        } else {
          setIsEditing(false);
          toast.error(
            loaded?.editLockReason ||
              "This service request can no longer be edited."
          );
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load request.");
    } finally {
      setLoading(false);
    }
  }, [requestId, wantsEditInitially]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      handledInitialEditRef.current = false;
      loadRequest();
    });
    return () => {
      active = false;
    };
  }, [loadRequest]);

  useEffect(() => {
    if (!activePhoto) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setActivePhoto(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activePhoto]);

  const handleStartEdit = async () => {
    setCheckingEdit(true);
    try {
      const latest = await refreshRequest();
      if (latest?.canEdit) {
        setIsEditing(true);
      } else {
        setIsEditing(false);
        toast.error(
          latest?.editLockReason ||
            "Editing is locked because an admin has already taken action on this request."
        );
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to verify request status."
      );
    } finally {
      setCheckingEdit(false);
    }
  };

  const handleSaved = (updatedRequest) => {
    setRequest(updatedRequest);
    setIsEditing(false);
    if (defaultEditing) {
      navigate(`/customer/requests/${requestId}`, { replace: true });
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (defaultEditing || searchParams.get("edit") === "true") {
      navigate(`/customer/requests/${requestId}`, { replace: true });
    }
  };

  const handleLockedDuringEdit = async () => {
    setIsEditing(false);
    try {
      await refreshRequest();
    } catch {
      // Keep current state if refresh fails
    }
    if (defaultEditing) {
      navigate(`/customer/requests/${requestId}`, { replace: true });
    }
  };

  const handleConfirmCancel = async () => {
    if (cancelling) return;
    setCancelling(true);
    try {
      await cancelRequest(requestId, "Cancelled by customer");
      toast.success("Request cancelled and removed from your active dashboard.");
      setShowCancelModal(false);
      setIsEditing(false);
      navigate("/customer/requests", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel request.");
    } finally {
      setCancelling(false);
    }
  };

  const handleOpenOriginal = () => {
    if (!activePhoto) return;

    if (!activePhoto.startsWith("data:")) {
      window.open(activePhoto, "_blank", "noopener,noreferrer");
      return;
    }

    try {
      const [header, base64Data] = activePhoto.split(",");
      const mimeMatch = header.match(/data:([^;]+);base64/);
      const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
      const binary = atob(base64Data || "");
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
      window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch {
      toast.error("Unable to open image in a new tab.");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 font-sans">
        <div className="h-6 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 font-sans">
        <button
          type="button"
          onClick={() => navigate("/customer/requests")}
          className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← Back to Requests
        </button>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <span>{error || "Request not found."}</span>
          <button
            type="button"
            onClick={loadRequest}
            className="self-start sm:self-auto rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const cancellable = ![
    "accepted",
    "booking_confirmed",
    "in_progress",
    "completed",
    "cancelled",
  ].includes(request.status);

  const canEdit = Boolean(request.canEdit);

  return (
    <div className="mx-auto max-w-5xl space-y-6 font-sans">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            onClick={() => navigate("/customer/requests")}
            className="mb-3 text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            ← Back to Requests
          </button>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {isEditing ? "Edit Service Request" : "Request Details"}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
            <span className="font-mono">{request.requestId || request._id}</span>
            {request.lastEditedByCustomerAt && (
              <span className="text-xs text-slate-400 dark:text-slate-500">
                • Last edited {formatDate(request.lastEditedByCustomerAt)}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <RequestStatusBadge status={request.status} />
          {canEdit && !isEditing && (
            <button
              type="button"
              onClick={handleStartEdit}
              disabled={checkingEdit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
            >
              <Pencil size={13} />
              <span>{checkingEdit ? "Checking..." : "Edit Request"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Editability Status Banner */}
      {canEdit && !isEditing && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-xs text-blue-800 sm:flex-row sm:items-center dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">
          <p>
            This request has not been acted on by an admin yet. You can edit the service details, schedule, address, description, or photos until the admin takes action.
          </p>
        </div>
      )}

      {!canEdit && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
          <Lock size={15} className="mt-0.5 shrink-0 text-amber-500" />
          <p>
            {request.hasAdminAction
              ? `Editing locked: an admin has already taken action on this request (${getStatusLabel(
                  request.status
                )}), so request details can no longer be changed.`
              : request.editLockReason ||
                "This service request can no longer be edited."}
          </p>
        </div>
      )}

      {isEditing && canEdit ? (
        <EditRequestForm
          request={request}
          onSaved={handleSaved}
          onCancel={handleCancelEdit}
          onLocked={handleLockedDuringEdit}
        />
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Service Information
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Service</p>
                <p className="mt-1 font-bold text-slate-800 dark:text-slate-200">
                  {request.service?.name}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Preferred Date</p>
                <p className="mt-1 font-bold text-slate-800 dark:text-slate-200">
                  {formatDate(request.preferredDate)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Preferred Time</p>
                <p className="mt-1 font-bold text-slate-800 dark:text-slate-200">
                  {request.preferredTime}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Address</p>
                <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">{request.address}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Description</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">{request.description}</p>
              </div>
            </div>
          </section>

          {/* Attached Photos Section */}
          {request.images && request.images.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Camera size={18} className="text-blue-600 dark:text-blue-400" />
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Attached Photos ({request.images.length})
                  </h2>
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Click photo to view full size
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-5">
                {request.images.map((img, idx) => {
                  const fullUrl = getUploadUrl(img);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhoto(fullUrl)}
                      aria-label={`View photo ${idx + 1} full size`}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100 cursor-pointer shadow-xs transition hover:shadow-md hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800"
                    >
                      <img
                        src={fullUrl}
                        alt={`Attached ${idx + 1}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          e.target.onerror = null;
                          if (img && !img.startsWith("data:") && fullUrl !== img) {
                            e.target.src = img;
                          }
                        }}
                      />
                      <div className="absolute inset-0 bg-black/30 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center text-white">
                        <Eye size={20} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Full Size Photo Lightbox Modal */}
          {activePhoto && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Photo preview"
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs transition-opacity"
              onClick={() => setActivePhoto(null)}
            >
              <div
                className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Top Bar */}
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Photo Preview
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleOpenOriginal}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      <span>Open Original</span>
                      <ExternalLink size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePhoto(null)}
                      aria-label="Close photo preview"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>

                {/* Image */}
                <div className="max-h-[75vh] overflow-auto bg-slate-950 p-2 flex items-center justify-center">
                  <img
                    src={activePhoto}
                    alt="Enlarged view"
                    className="max-h-[72vh] w-auto max-w-full object-contain rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}

          {cancellable && (
            <div className="flex flex-wrap items-center gap-3">
              {canEdit && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  disabled={checkingEdit}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/60 disabled:opacity-50"
                >
                  <Pencil size={14} />
                  <span>{checkingEdit ? "Checking..." : "Edit Request"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-red-600/20 hover:bg-red-700 transition cursor-pointer"
              >
                Cancel Request
              </button>
            </div>
          )}

          <ConfirmModal
            open={showCancelModal}
            title="Cancel Service Request?"
            message="Are you sure you want to cancel this service request? Cancelled requests will be removed from your active requests list."
            confirmText={cancelling ? "Cancelling..." : "Yes, Cancel Request"}
            cancelText="Keep Request"
            variant="danger"
            loading={cancelling}
            onConfirm={handleConfirmCancel}
            onCancel={() => !cancelling && setShowCancelModal(false)}
          />
        </>
      )}
    </div>
  );
};

export default RequestDetails;
