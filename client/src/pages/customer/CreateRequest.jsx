import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { createRequest, getMyRequests } from "../../services/requestService";
import { getServices } from "../../services/serviceCatalogService";
import { getCategoryName, resolveServiceImage } from "../../utils/format";
import { getStatusLabel } from "../../utils/requestStatus";
import ScheduleWindowFields from "../../components/customer/ScheduleWindowFields";
import {
  buildActiveServiceRequestMap,
  buildRequestFormPayload,
  selectValidRequestPhotos,
  validateScheduleInputs,
} from "../../utils/requestFormHelpers";
import {
  AlertCircle,
  Clock,
  MapPin,
  FileText,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Camera,
  X,
  Upload,
  Plus,
} from "lucide-react";

const CreateRequest = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [formData, setFormData] = useState({
    serviceId: searchParams.get("serviceId") || "",
    preferredDate: "",
    preferredTime: "",
    address: "",
    description: "",
  });

  const [photos, setPhotos] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [scheduleErrors, setScheduleErrors] = useState({
    preferredDate: "",
    preferredTime: "",
  });
  const previewUrlsRef = useRef(new Set());

  const loadServicesCatalog = async () => {
    setServicesLoading(true);
    setServicesError("");
    try {
      const [servicesData, requestsData] = await Promise.all([
        getServices(),
        getMyRequests().catch(() => ({ requests: [] })),
      ]);
      const list = servicesData.services || (Array.isArray(servicesData) ? servicesData : []);
      setServices(list.filter((s) => s.isActive !== false));
      setMyRequests(requestsData.requests || []);
    } catch (err) {
      setServicesError(err.response?.data?.message || "Failed to load services.");
      toast.error("Failed to load services.");
    } finally {
      setServicesLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadServicesCatalog();
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextData = {
      ...formData,
      [name]: value,
    };
    setFormData(nextData);

    if (name === "preferredDate" || name === "preferredTime") {
      const check = validateScheduleInputs(
        nextData.preferredDate,
        nextData.preferredTime,
        { requireTime: false }
      );
      setScheduleErrors(check.errors);
    }
  };

  const handleInvalidSchedule = () => {
    const check = validateScheduleInputs(
      formData.preferredDate,
      formData.preferredTime,
      { requireTime: true }
    );
    setScheduleErrors(check.errors);
  };

  const addSelectedPhotos = (files) => {
    if (!files.length) return;
    const currentBytes = photos.reduce((sum, file) => sum + (file.size || 0), 0);
    const { filesToAdd, errors } = selectValidRequestPhotos(
      files,
      photos.length,
      currentBytes
    );
    errors.forEach((msg) => toast.error(msg));

    if (filesToAdd.length > 0) {
      const newPreviews = filesToAdd.map((file) => {
        const url = URL.createObjectURL(file);
        previewUrlsRef.current.add(url);
        return url;
      });
      setPhotos((prev) => [...prev, ...filesToAdd]);
      setPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handlePhotoChange = (event) => {
    const files = Array.from(event.target.files || []);
    addSelectedPhotos(files);
    event.target.value = "";
  };

  const handleDropPhotos = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const files = Array.from(event.dataTransfer?.files || []);
    addSelectedPhotos(files);
  };

  const removePhoto = (index) => {
    const url = previews[index];
    if (url) {
      URL.revokeObjectURL(url);
      previewUrlsRef.current.delete(url);
    }
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const activeRequestByServiceId = buildActiveServiceRequestMap(myRequests);
  const blockingRequest = formData.serviceId
    ? activeRequestByServiceId.get(formData.serviceId)
    : null;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (blockingRequest) {
      const ref = blockingRequest.requestId || blockingRequest._id?.slice(-8);
      toast.error(
        `You already have an active request (${ref}) for this service. Wait until it is completed before requesting it again.`
      );
      return;
    }

    const scheduleCheck = validateScheduleInputs(
      formData.preferredDate,
      formData.preferredTime,
      { requireTime: true }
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

    setLoading(true);

    try {
      const payload = buildRequestFormPayload(formData, photos);
      await createRequest(payload);
      toast.success("Service request created successfully.");
      navigate("/customer/requests");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to create service request."
      );
      if (error.response?.status === 409) {
        getMyRequests()
          .then((res) => setMyRequests(res.requests || []))
          .catch(() => {});
      }
    } finally {
      setLoading(false);
    }
  };

  const selectedService = services.find((s) => s._id === formData.serviceId);
  const selectedCategoryName = getCategoryName(selectedService?.category);

  const imgSrc = resolveServiceImage(selectedService);

  return (
    <div className="mx-auto max-w-4xl space-y-8 font-sans">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 sm:p-8 text-white shadow-xl dark:border dark:border-slate-800">
        <div className="pointer-events-none absolute inset-0 -z-0">
          <div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-blue-500/20 blur-2xl" />
        </div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200 backdrop-blur-md">
            <Sparkles size={13} className="text-amber-300" />
            <span>Step 1 of Service Lifecycle</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl text-white">
            Create New Service Request
          </h1>
          <p className="mt-2 text-xs text-slate-300 sm:text-sm max-w-xl">
            Choose your service, specify preferred timing, and tell us your
            location to receive an upfront, transparent digital quotation.
          </p>
        </div>
      </div>

      {/* Selected Service Visual Card (when chosen) */}
      {selectedService && (
        <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white p-5 shadow-sm transition-all duration-300 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-28 w-full sm:w-40 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-950 shrink-0">
              <img
                src={imgSrc}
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
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {selectedService.description}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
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

      {/* Main Request Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Service Selector */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Select Service Category
          </label>
          {servicesError ? (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              <span>{servicesError}</span>
              <button
                type="button"
                onClick={loadServicesCatalog}
                className="rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700 transition cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : null}
          <select
            name="serviceId"
            value={formData.serviceId}
            onChange={handleChange}
            disabled={servicesLoading}
            required
            className="w-full rounded-xl border border-slate-200 bg-white py-3.5 px-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">
              {servicesLoading ? "Loading available services..." : "-- Choose a service from catalog --"}
            </option>
            {services.map((service) => {
              const existingActive = activeRequestByServiceId.get(service._id);
              const isSelected = formData.serviceId === service._id;
              return (
                <option
                  key={service._id}
                  value={service._id}
                  disabled={Boolean(existingActive) && !isSelected}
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
                <div>
                  <p className="font-bold">
                    Active Request Exists ({blockingRequest.requestId || blockingRequest._id?.slice(-8)}) —{" "}
                    {getStatusLabel(blockingRequest.status)}
                  </p>
                  <p className="mt-0.5 leading-relaxed">
                    You cannot submit another request for this service while your previous request is still pending or in progress. Wait until it is completed to request it again.
                  </p>
                </div>
              </div>
              <Link
                to={`/customer/requests/${blockingRequest._id}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                <span>View Existing Request</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </div>

        {/* Schedule */}
        <ScheduleWindowFields
          preferredDate={formData.preferredDate}
          preferredTime={formData.preferredTime}
          errors={scheduleErrors}
          onChange={handleChange}
          onInvalidSchedule={handleInvalidSchedule}
        />

        {/* Address & Location */}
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

        {/* Problem Description */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <FileText size={14} className="text-blue-600 dark:text-blue-400" />
              <span>Issue Details & Service Scope</span>
            </label>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              {formData.description.length} / 2000
            </span>
          </div>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe the issue in detail (e.g., AC cooling stopped, water pipe leaking under vanity, master breaker trips when kettle turns on)..."
            required
            minLength={10}
            maxLength={2000}
            rows="4"
            className="w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
          />
        </div>

        {/* Optional Photos Upload (Everything contained cleanly inside the box) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-2">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <Camera size={14} className="text-blue-600 dark:text-blue-400" />
              <span>Upload Photos (Optional)</span>
            </label>
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              {photos.length} / 5 photos
            </span>
          </div>

          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Attach clear photos of the damage, unit model label, or workspace to help technicians assess the job and provide an accurate quotation.
          </p>

          {/* Unified Upload Box Container (Photos and upload button all stay inside) */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDropPhotos}
            className={`rounded-2xl border-2 border-dashed p-5 transition-colors ${
              isDragging
                ? "border-blue-500 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/30"
                : "border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/40"
            }`}
          >
            {photos.length === 0 ? (
              // Empty State - Click anywhere inside the box to upload
              <label className="group flex flex-col items-center justify-center p-6 text-center cursor-pointer">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition group-hover:scale-110 dark:bg-blue-950/60 dark:text-blue-400 shadow-xs">
                  <Upload size={22} />
                </div>
                <p className="mt-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                  Click to browse photos or drag & drop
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
              // Photos Grid Displayed Strictly Inside the Box
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {previews.map((preview, index) => (
                    <div
                      key={index}
                      className="group relative aspect-square sm:h-28 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <img
                        src={preview}
                        alt={`Upload ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        aria-label="Remove photo"
                        className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:bg-red-700 active:scale-95"
                      >
                        <X size={13} />
                      </button>
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 px-1.5 py-0.5 text-[9px] text-white truncate text-center">
                        {(photos[index]?.size / (1024 * 1024)).toFixed(1)} MB
                      </div>
                    </div>
                  ))}

                  {/* Add More Tile inside the box if < 5 */}
                  {photos.length < 5 && (
                    <label className="flex aspect-square sm:h-28 flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-300 bg-white text-center cursor-pointer transition hover:bg-blue-50/50 hover:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700/60 shadow-xs">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                        <Plus size={16} />
                      </div>
                      <span className="mt-1.5 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        Add More
                      </span>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500">
                        ({5 - photos.length} left)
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
                  <span>{photos.length} of 5 photos attached</span>
                  <span className="text-[10px] text-slate-400">Click ✕ on any photo to remove</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={() => navigate("/customer/requests")}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || Boolean(blockingRequest)}
            className="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-700 hover:shadow-lg disabled:opacity-50"
          >
            <span>{loading ? "Submitting Request..." : "Submit Service Request"}</span>
            <ArrowRight
              size={14}
              className="transition-transform group-hover:translate-x-1"
            />
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateRequest;
