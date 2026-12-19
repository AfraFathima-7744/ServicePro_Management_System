import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Camera,
  Clock,
  FileText,
  MapPin,
  Plus,
  Save,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import ScheduleWindowFields from "./ScheduleWindowFields";
import { getMyRequests, updateRequest } from "../../services/requestService";
import { getServices } from "../../services/serviceCatalogService";
import {
  getCategoryName,
  getUploadUrl,
  resolveServiceImage,
} from "../../utils/format";
import { getStatusLabel } from "../../utils/requestStatus";
import {
  MAX_REQUEST_PHOTOS,
  buildActiveServiceRequestMap,
  buildRequestFormPayload,
  selectValidRequestPhotos,
  toDateInputValue,
  validateScheduleInputs,
} from "../../utils/requestFormHelpers";

const EditRequestForm = ({ request, onSaved, onCancel, onLocked }) => {
  const initialServiceId =
    request?.service?._id ||
    (typeof request?.service === "string" ? request.service : "");
  const initialDate = toDateInputValue(request?.preferredDate);
  const initialTime = request?.preferredTime || "";

  const [services, setServices] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    serviceId: initialServiceId,
    preferredDate: initialDate,
    preferredTime: initialTime,
    address: request?.address || "",
    description: request?.description || "",
  });
  const [scheduleErrors, setScheduleErrors] = useState({
    preferredDate: "",
    preferredTime: "",
  });

  const [existingPhotos, setExistingPhotos] = useState(
    Array.isArray(request?.images) ? request.images : []
  );
  const [newPhotos, setNewPhotos] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const previewUrlsRef = useRef(new Set());

  useEffect(() => {
    const loadServices = async () => {
      try {
        const [data, requestsData] = await Promise.all([
          getServices(),
          getMyRequests().catch(() => ({ requests: [] })),
        ]);
        const rawList = data.services || (Array.isArray(data) ? data : []);
        const activeList = rawList.filter((s) => s.isActive !== false);

        if (
          request?.service?._id &&
          !activeList.some((s) => s._id === request.service._id)
        ) {
          activeList.unshift(request.service);
        }

        setServices(activeList);
        setMyRequests(requestsData.requests || []);
      } catch {
        toast.error("Failed to load services.");
      }
    };

    loadServices();
  }, [request]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const totalPhotosCount = existingPhotos.length + newPhotos.length;

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextData = { ...formData, [name]: value };
    setFormData(nextData);

    if (name === "preferredDate" || name === "preferredTime") {
      const check = validateScheduleInputs(
        nextData.preferredDate,
        nextData.preferredTime,
        {
          allowUnchanged: true,
          initialDate,
          initialTime,
          requireTime: false,
        }
      );
      setScheduleErrors(check.errors);
    }
  };

  const handleInvalidSchedule = () => {
    const check = validateScheduleInputs(
      formData.preferredDate,
      formData.preferredTime,
      {
        allowUnchanged: true,
        initialDate,
        initialTime,
        requireTime: true,
      }
    );
    setScheduleErrors(check.errors);
  };

  const handlePhotoChange = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const currentNewBytes = newPhotos.reduce(
      (sum, file) => sum + (file.size || 0),
      0
    );
    const { filesToAdd, errors } = selectValidRequestPhotos(
      files,
      totalPhotosCount,
      currentNewBytes
    );
    errors.forEach((msg) => toast.error(msg));

    if (filesToAdd.length > 0) {
      const created = filesToAdd.map((file) => {
        const url = URL.createObjectURL(file);
        previewUrlsRef.current.add(url);
        return url;
      });
      setNewPhotos((prev) => [...prev, ...filesToAdd]);
      setNewPreviews((prev) => [...prev, ...created]);
    }

    event.target.value = "";
  };

  const handleRemoveExistingPhoto = (index) => {
    setExistingPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRemoveNewPhoto = (index) => {
    const url = newPreviews[index];
    if (url) {
      URL.revokeObjectURL(url);
      previewUrlsRef.current.delete(url);
    }
    setNewPhotos((prev) => prev.filter((_, idx) => idx !== index));
    setNewPreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const activeRequestByServiceId = buildActiveServiceRequestMap(
    myRequests,
    request?._id
  );
  const blockingRequest =
    formData.serviceId && formData.serviceId !== initialServiceId
      ? activeRequestByServiceId.get(formData.serviceId)
      : null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.serviceId) {
      toast.error("Please select a service.");
      return;
    }

    if (blockingRequest) {
      const ref = blockingRequest.requestId || blockingRequest._id?.slice(-8);
      toast.error(
        `You already have an active request (${ref}) for this service. Wait until it is completed before selecting it.`
      );
      return;
    }

    const scheduleCheck = validateScheduleInputs(
      formData.preferredDate,
      formData.preferredTime,
      {
        allowUnchanged: true,
        initialDate,
        initialTime,
        requireTime: true,
      }
    );
    setScheduleErrors(scheduleCheck.errors);
    if (!scheduleCheck.valid) {
      const firstError =
        scheduleCheck.errors.preferredDate ||
        scheduleCheck.errors.preferredTime ||
        "Please select a valid future date and time.";
      toast.error(firstError);
      return;
    }

    if (formData.address.trim().length < 10) {
      toast.error("Service address must be at least 10 characters.");
      return;
    }

    if (formData.description.trim().length < 10) {
      toast.error("Issue details must be at least 10 characters.");
      return;
    }

    if (formData.description.trim().length > 2000) {
      toast.error("Issue details cannot exceed 2000 characters.");
      return;
    }

    setSaving(true);
    try {
      const payload = buildRequestFormPayload(
        formData,
        newPhotos,
        existingPhotos
      );
      const data = await updateRequest(request._id, payload);
      toast.success("Service request updated successfully.");
      onSaved(data.request);
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to update service request.";
      const code = err.response?.data?.code;
      toast.error(message);

      if (
        err.response?.status === 403 ||
        code === "REQUEST_LOCKED_BY_ADMIN" ||
        code === "REQUEST_NOT_EDITABLE"
      ) {
        onLocked();
      }
    } finally {
      setSaving(false);
    }
  };

  const selectedService =
    services.find((s) => s._id === formData.serviceId) || request?.service;
  const selectedCategoryName = getCategoryName(selectedService?.category);
  const serviceImgSrc = resolveServiceImage(selectedService);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {selectedService && (
        <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-28 w-full sm:w-40 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-950 shrink-0">
              <img
                src={serviceImgSrc}
                alt={selectedService.name}
                className="h-full w-full object-cover"
              />
              <span className="absolute top-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-800 shadow-sm dark:bg-slate-900/90 dark:text-slate-200">
                {selectedCategoryName}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                {selectedService.name}
              </h3>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
                <span className="font-bold text-blue-600 dark:text-blue-400 font-heading text-sm">
                  Starting from LKR {Number(selectedService.price || 0).toLocaleString()}
                </span>
                <span className="text-slate-400 dark:text-slate-600">•</span>
                <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Clock size={13} className="text-blue-500 dark:text-blue-400" />
                  {selectedService.duration || "1 - 2 Hours"}
                </span>
                <span className="text-slate-400 dark:text-slate-600">•</span>
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <ShieldCheck size={14} />
                  Verified Master Tech
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          Select Service Category
        </label>
        <select
          name="serviceId"
          value={formData.serviceId}
          onChange={handleChange}
          required
          className="w-full rounded-xl border border-slate-200 bg-white py-3.5 px-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="">-- Choose a service from catalog --</option>
          {services.map((service) => {
            const existingActive =
              service._id !== initialServiceId
                ? activeRequestByServiceId.get(service._id)
                : null;
            return (
              <option
                key={service._id}
                value={service._id}
                disabled={Boolean(existingActive) && formData.serviceId !== service._id}
              >
                {service.name} (from LKR {Number(service.price || 0).toLocaleString()})
                {existingActive ? " — Active request in progress" : ""}
              </option>
            );
          })}
        </select>

        {blockingRequest && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row sm:items-center dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <p>
                Active request ({blockingRequest.requestId || blockingRequest._id?.slice(-8)} —{" "}
                {getStatusLabel(blockingRequest.status)}) already exists for this service. Choose a completed or unused service.
              </p>
            </div>
            <Link
              to={`/customer/requests/${blockingRequest._id}`}
              className="shrink-0 font-bold underline"
            >
              View Request
            </Link>
          </div>
        )}
      </div>

      <ScheduleWindowFields
        preferredDate={formData.preferredDate}
        preferredTime={formData.preferredTime}
        errors={scheduleErrors}
        onChange={handleChange}
        onInvalidSchedule={handleInvalidSchedule}
        allowPastUnchanged
        initialDate={initialDate}
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          <MapPin size={14} className="text-blue-600 dark:text-blue-400" />
          <span>Service Address & Directions</span>
        </label>
        <textarea
          name="address"
          value={formData.address}
          onChange={handleChange}
          placeholder="No. 123, Galle Road, Colombo 03 (Include landmarks or apartment number)"
          required
          minLength={10}
          rows="3"
          className="w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <FileText size={14} className="text-blue-600 dark:text-blue-400" />
            <span>Issue Details & Service Scope</span>
          </label>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            {formData.description.length} / 2000
          </span>
        </div>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Describe the issue in detail..."
          required
          minLength={10}
          maxLength={2000}
          rows="4"
          className="w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between mb-2">
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <Camera size={14} className="text-blue-600 dark:text-blue-400" />
            <span>Attached Photos (Optional)</span>
          </label>
          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            {totalPhotosCount} / {MAX_REQUEST_PHOTOS} photos
          </span>
        </div>

        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Keep existing photos, remove ones no longer needed, or upload new photos (Max 5 photos, 5MB each).
        </p>

        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-5 transition-colors dark:border-slate-700 dark:bg-slate-800/40">
          {totalPhotosCount === 0 ? (
            <label className="group flex flex-col items-center justify-center p-6 text-center cursor-pointer">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition group-hover:scale-110 dark:bg-blue-950/60 dark:text-blue-400 shadow-xs">
                <Upload size={22} />
              </div>
              <p className="mt-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                Click to browse photos
              </p>
              <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                Supports JPG, PNG, WEBP (Max 5MB each, 10MB total, up to 5 photos)
              </p>
              <input
                type="file"
                name="photos"
                accept="image/jpeg,image/png,image/webp,image/jpg"
                multiple
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {existingPhotos.map((img, index) => (
                  <div
                    key={`existing-${index}`}
                    className="group relative aspect-square sm:h-28 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <img
                      src={getUploadUrl(img)}
                      alt={`Saved ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveExistingPhoto(index)}
                      aria-label="Remove existing photo"
                      className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:bg-red-700 active:scale-95"
                    >
                      <X size={13} />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 bg-slate-900/70 px-1.5 py-0.5 text-[9px] text-white truncate text-center">
                      Saved
                    </div>
                  </div>
                ))}

                {newPreviews.map((preview, index) => (
                  <div
                    key={`new-${index}`}
                    className="group relative aspect-square sm:h-28 overflow-hidden rounded-xl border border-blue-300 bg-white shadow-xs dark:border-blue-700 dark:bg-slate-800"
                  >
                    <img
                      src={preview}
                      alt={`New upload ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveNewPhoto(index)}
                      aria-label="Remove new photo"
                      className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:bg-red-700 active:scale-95"
                    >
                      <X size={13} />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 bg-blue-600/80 px-1.5 py-0.5 text-[9px] text-white truncate text-center">
                      New ({(newPhotos[index]?.size / (1024 * 1024)).toFixed(1)} MB)
                    </div>
                  </div>
                ))}

                {totalPhotosCount < MAX_REQUEST_PHOTOS && (
                  <label className="flex aspect-square sm:h-28 flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-300 bg-white text-center cursor-pointer transition hover:bg-blue-50/50 hover:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700/60 shadow-xs">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                      <Plus size={16} />
                    </div>
                    <span className="mt-1.5 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                      Add More
                    </span>
                    <span className="text-[9px] text-slate-400 dark:text-slate-500">
                      ({MAX_REQUEST_PHOTOS - totalPhotosCount} left)
                    </span>
                    <input
                      type="file"
                      name="photos"
                      accept="image/jpeg,image/png,image/webp,image/jpg"
                      multiple
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-slate-700/80 pt-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {totalPhotosCount} of {MAX_REQUEST_PHOTOS} photos attached
                </span>
                <span className="text-[10px] text-slate-400">
                  Click ✕ on any photo to remove
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || Boolean(blockingRequest)}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-700 hover:shadow-lg disabled:opacity-50"
        >
          <Save size={14} />
          <span>{saving ? "Saving Changes..." : "Save Changes"}</span>
        </button>
      </div>
    </form>
  );
};

export default EditRequestForm;
