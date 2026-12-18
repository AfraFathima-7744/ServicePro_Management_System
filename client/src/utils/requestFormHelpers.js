const ALLOWED_REQUEST_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
];

export const MAX_REQUEST_PHOTOS = 5;
const MAX_REQUEST_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_TOTAL_REQUEST_PHOTO_BYTES = 10 * 1024 * 1024;

export const toDateInputValue = (value) => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getScheduleBounds = (now = new Date()) => {
  const todayDate = toDateInputValue(now);
  const nextMinute = new Date(now.getTime() + 60 * 1000);
  const nextMinuteDate = toDateInputValue(nextMinute);

  if (nextMinuteDate === todayDate) {
    const hh = String(nextMinute.getHours()).padStart(2, "0");
    const mm = String(nextMinute.getMinutes()).padStart(2, "0");
    return {
      todayDate,
      minDate: todayDate,
      minTimeForToday: `${hh}:${mm}`,
      noTimeLeftToday: false,
    };
  }

  return {
    todayDate,
    minDate: nextMinuteDate,
    minTimeForToday: "23:59",
    noTimeLeftToday: true,
  };
};

export const validateScheduleInputs = (
  preferredDate,
  preferredTime,
  {
    allowUnchanged = false,
    initialDate = "",
    initialTime = "",
    requireTime = true,
    now = new Date(),
  } = {}
) => {
  const errors = { preferredDate: "", preferredTime: "" };
  const dateTrimmed = typeof preferredDate === "string" ? preferredDate.trim() : "";
  const timeTrimmed = typeof preferredTime === "string" ? preferredTime.trim() : "";

  if (!dateTrimmed) {
    errors.preferredDate = "Preferred date is required.";
    if (requireTime && !timeTrimmed) {
      errors.preferredTime = "Preferred time is required.";
    }
    return { valid: false, errors };
  }

  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateTrimmed);
  if (!ymdMatch) {
    errors.preferredDate = "Please enter a valid date.";
    return { valid: false, errors };
  }

  const year = Number(ymdMatch[1]);
  const month = Number(ymdMatch[2]);
  const day = Number(ymdMatch[3]);
  const parsedDate = new Date(year, month - 1, day);
  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    errors.preferredDate = "Please enter a valid calendar date.";
    return { valid: false, errors };
  }

  if (allowUnchanged && dateTrimmed === initialDate && timeTrimmed === initialTime) {
    return { valid: true, errors };
  }

  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const bounds = getScheduleBounds(now);

  if (parsedDate < todayStart) {
    errors.preferredDate =
      "Preferred date cannot be in the past. Please choose today or a future date.";
  } else if (dateTrimmed === bounds.todayDate && bounds.noTimeLeftToday) {
    errors.preferredDate =
      "No future time slots remain today. Please choose tomorrow or a future date.";
  }

  if (!timeTrimmed) {
    if (requireTime) {
      errors.preferredTime = "Preferred time is required.";
    }
    return {
      valid: !errors.preferredDate && !errors.preferredTime,
      errors,
    };
  }

  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeTrimmed);
  if (!timeMatch) {
    errors.preferredTime = "Please enter a valid preferred time.";
    return { valid: false, errors };
  }

  if (!errors.preferredDate) {
    const scheduled = new Date(
      year,
      month - 1,
      day,
      Number(timeMatch[1]),
      Number(timeMatch[2]),
      0,
      0
    );
    if (scheduled <= now) {
      errors.preferredTime =
        "Preferred time must be in the future. Past times cannot be selected for today.";
    }
  }

  return {
    valid: !errors.preferredDate && !errors.preferredTime,
    errors,
  };
};

export const selectValidRequestPhotos = (
  files,
  currentCount,
  currentBytes = 0
) => {
  const remainingSlots = MAX_REQUEST_PHOTOS - currentCount;
  if (remainingSlots <= 0) {
    return {
      filesToAdd: [],
      errors: [`You can upload a maximum of ${MAX_REQUEST_PHOTOS} photos.`],
    };
  }

  const errors = [];
  const filesToAdd = [];
  let runningBytes = currentBytes;

  for (const file of files) {
    if (!ALLOWED_REQUEST_IMAGE_TYPES.includes(file.type)) {
      errors.push(`${file.name} is not a supported format (JPG, PNG, WEBP).`);
      continue;
    }
    if (file.size > MAX_REQUEST_PHOTO_BYTES) {
      errors.push(`${file.name} exceeds the 5MB size limit.`);
      continue;
    }
    if (filesToAdd.length >= remainingSlots) {
      errors.push(`Only ${remainingSlots} more photo(s) could be added (max ${MAX_REQUEST_PHOTOS}).`);
      break;
    }
    if (runningBytes + file.size > MAX_TOTAL_REQUEST_PHOTO_BYTES) {
      errors.push(`${file.name} exceeds the 10MB combined photo upload limit.`);
      continue;
    }
    runningBytes += file.size;
    filesToAdd.push(file);
  }

  return { filesToAdd, errors };
};

export const buildActiveServiceRequestMap = (requests, excludeRequestId = null) => {
  const activeMap = new Map();
  if (!Array.isArray(requests)) return activeMap;

  const terminalFallback = new Set(["completed", "cancelled", "rejected", "expired"]);

  for (const req of requests) {
    if (!req || (excludeRequestId && req._id === excludeRequestId)) continue;

    const isActive =
      typeof req.isActiveRequest === "boolean"
        ? req.isActiveRequest
        : !terminalFallback.has(
            String(req.effectiveStatus || req.status || "")
              .trim()
              .toLowerCase()
              .replace(/[\s-]+/g, "_")
          );

    if (!isActive) continue;

    const svcId =
      req.service?._id || (typeof req.service === "string" ? req.service : "");
    if (svcId && !activeMap.has(svcId)) {
      activeMap.set(svcId, req);
    }
  }

  return activeMap;
};

export const buildRequestFormPayload = (formData, newPhotos = [], existingImages = undefined) => {
  if (newPhotos.length === 0) {
    const jsonPayload = {
      serviceId: formData.serviceId,
      preferredDate: formData.preferredDate,
      preferredTime: formData.preferredTime,
      address: formData.address.trim(),
      description: formData.description.trim(),
    };
    if (existingImages !== undefined) {
      jsonPayload.existingImages = existingImages;
    }
    return jsonPayload;
  }

  const payload = new FormData();
  payload.append("serviceId", formData.serviceId);
  payload.append("preferredDate", formData.preferredDate);
  payload.append("preferredTime", formData.preferredTime);
  payload.append("address", formData.address.trim());
  payload.append("description", formData.description.trim());

  if (existingImages !== undefined) {
    payload.append("existingImages", JSON.stringify(existingImages));
  }

  newPhotos.forEach((file) => {
    payload.append("photos", file);
  });

  return payload;
};
