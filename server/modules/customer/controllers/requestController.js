const mongoose = require("mongoose");

const ServiceRequest = require("../../../models/ServiceRequest");
const Service = require("../../../models/Service");
const Quotation = require("../../../models/Quotation");
const getNextId = require("../../../utils/getNextId");
const {
  normalizeStatusKey: normalizeStatus,
  hasValidImageSignature,
  isSafeHttpOrDataImageUrl,
} = require("../utils/domainHelpers");
const {
  markActivityNotificationsRead,
} = require("./notificationController");

const MAX_TOTAL_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_STORED_IMAGES_BYTES = 12 * 1024 * 1024;
const MAX_REQUEST_PHOTOS = 5;

const toDateKey = (value) => {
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

const parseDateOnly = (preferredDate) => {
  if (typeof preferredDate === "string") {
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(preferredDate.trim());
    if (ymdMatch) {
      const year = Number(ymdMatch[1]);
      const month = Number(ymdMatch[2]);
      const day = Number(ymdMatch[3]);
      const parsed = new Date(year, month - 1, day);
      if (
        parsed.getFullYear() !== year ||
        parsed.getMonth() !== month - 1 ||
        parsed.getDate() !== day
      ) {
        return null;
      }
      parsed.setHours(0, 0, 0, 0);
      return parsed;
    }
  }

  const parsed = new Date(preferredDate);
  if (Number.isNaN(parsed.getTime())) return null;
  parsed.setHours(0, 0, 0, 0);
  return parsed;
};

const parseTimeParts = (timeValue) => {
  const trimmed = typeof timeValue === "string" ? timeValue.trim() : "";
  if (!trimmed) {
    return { valid: false, message: "Preferred time is required." };
  }

  const match24 = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(trimmed);
  if (match24) {
    const hours = Number(match24[1]);
    const minutes = Number(match24[2]);
    return {
      valid: true,
      hours,
      minutes,
      normalized: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
    };
  }

  const match12 = /^(1[0-2]|0?[1-9]):([0-5]\d)\s*(AM|PM)$/i.exec(trimmed);
  if (match12) {
    let hours = Number(match12[1]);
    const minutes = Number(match12[2]);
    const meridiem = match12[3].toUpperCase();
    if (meridiem === "AM" && hours === 12) hours = 0;
    if (meridiem === "PM" && hours !== 12) hours += 12;
    return {
      valid: true,
      hours,
      minutes,
      normalized: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
    };
  }

  return {
    valid: false,
    message: "Please enter a valid preferred time (HH:MM).",
  };
};

const validatePreferredSchedule = (
  preferredDate,
  preferredTime,
  { existingDate = null, existingTime = null, now = new Date() } = {}
) => {
  const requestDate = parseDateOnly(preferredDate);
  if (!requestDate) {
    return { valid: false, field: "preferredDate", message: "Invalid preferred date." };
  }

  const timeInfo = parseTimeParts(preferredTime);
  if (!timeInfo.valid) {
    return { valid: false, field: "preferredTime", message: timeInfo.message };
  }

  if (existingDate && existingTime !== null && existingTime !== undefined) {
    const existingTimeInfo = parseTimeParts(existingTime);
    const sameDate = toDateKey(existingDate) === toDateKey(requestDate);
    const sameTime = existingTimeInfo.valid
      ? existingTimeInfo.normalized === timeInfo.normalized
      : String(existingTime).trim() === String(preferredTime).trim();
    if (sameDate && sameTime) {
      return { valid: true, date: requestDate, time: timeInfo.normalized };
    }
  }

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  if (requestDate < today) {
    return {
      valid: false,
      field: "preferredDate",
      message: "Preferred date cannot be in the past. Please choose today or a future date.",
    };
  }

  const scheduledDateTime = new Date(
    requestDate.getFullYear(),
    requestDate.getMonth(),
    requestDate.getDate(),
    timeInfo.hours,
    timeInfo.minutes,
    0,
    0
  );

  if (scheduledDateTime <= now) {
    return {
      valid: false,
      field: "preferredTime",
      message: "Preferred time cannot be in the past. Please choose a future time.",
    };
  }

  return { valid: true, date: requestDate, time: timeInfo.normalized };
};

const validateAndFindActiveService = async (serviceId) => {
  if (!mongoose.Types.ObjectId.isValid(serviceId)) {
    return { errorStatus: 400, errorMessage: "Invalid service ID." };
  }

  const service = await Service.findOne({
    _id: serviceId,
    $or: [
      { isActive: true },
      { isActive: { $ne: false }, status: "Active" },
      { status: { $regex: /^active$/i } },
    ],
  });

  if (!service) {
    return { errorStatus: 404, errorMessage: "Service not found or unavailable." };
  }

  return { service };
};

const populateCustomerRequest = (query) =>
  query
    .populate("service", "name category price duration image")
    .populate("customer", "firstName lastName email phone");

const getRecordKeySetFromAuditLogs = async (requests) => {
  const auditedIds = new Set();
  if (!requests.length || !mongoose.connection?.db) return auditedIds;

  const customerByRecordKey = new Map();
  const candidateRecordIds = [];

  for (const reqDoc of requests) {
    const customerId = String(reqDoc.customer?._id || reqDoc.customer || "");
    const idStr = reqDoc._id ? String(reqDoc._id) : "";
    if (idStr) {
      customerByRecordKey.set(idStr, customerId);
      candidateRecordIds.push(idStr, reqDoc._id);
    }
    if (reqDoc.requestId) {
      customerByRecordKey.set(reqDoc.requestId, customerId);
      candidateRecordIds.push(reqDoc.requestId);
    }
  }

  if (candidateRecordIds.length === 0) return auditedIds;

  try {
    const logs = await mongoose.connection.db
      .collection("auditlogs")
      .find({
        module: /request/i,
        recordId: { $in: candidateRecordIds },
      })
      .project({ recordId: 1, user: 1 })
      .toArray();

    for (const log of logs) {
      const recKey = log?.recordId ? String(log.recordId) : "";
      if (!recKey) continue;
      const ownerId = customerByRecordKey.get(recKey);
      const actorId = log?.user ? String(log.user) : "";
      if (ownerId && actorId && ownerId === actorId) continue;
      auditedIds.add(recKey);
    }
  } catch (auditErr) {
    console.error("Audit log editability lookup error:", auditErr);
  }

  return auditedIds;
};

const ACTIVE_BOOKING_STATUSES = new Set([
  "pending",
  "confirmed",
  "assigned",
  "in_progress",
]);

const RESOLVED_REQUEST_STATUSES = new Set(["completed", "cancelled"]);
const CONVERTED_TO_BOOKING_REQUEST_STATUSES = new Set([
  "booking_confirmed",
  "in_progress",
  "completed",
]);
const RESOLVED_QUOTE_STATUSES = new Set(["rejected", "expired", "cancelled"]);

const resolveRequestLifecycle = (reqStatusRaw, reqQuotes = [], reqBookings = [], now = new Date()) => {
  const reqStatus = normalizeStatus(reqStatusRaw || "submitted");

  if (reqStatus === "completed") {
    return { effectiveStatus: "completed", isActiveRequest: false };
  }

  if (reqStatus === "cancelled") {
    return { effectiveStatus: "cancelled", isActiveRequest: false };
  }

  if (reqBookings.length > 0) {
    const bookingStatuses = reqBookings.map((b) => normalizeStatus(b.status));
    const hasActiveBooking = bookingStatuses.some(
      (st) => ACTIVE_BOOKING_STATUSES.has(st) || !RESOLVED_REQUEST_STATUSES.has(st)
    );
    if (hasActiveBooking) {
      const activeSt =
        bookingStatuses.find((st) => !RESOLVED_REQUEST_STATUSES.has(st)) || reqStatus;
      return { effectiveStatus: activeSt, isActiveRequest: true };
    }
    if (bookingStatuses.includes("completed")) {
      return { effectiveStatus: "completed", isActiveRequest: false };
    }
    return { effectiveStatus: "cancelled", isActiveRequest: false };
  }

  if (reqQuotes.length > 0) {
    const quoteStatuses = reqQuotes.map((q) => {
      const st = normalizeStatus(q.status);
      if (
        (st === "pending" || st === "sent") &&
        q.validUntil &&
        now > new Date(q.validUntil)
      ) {
        return "expired";
      }
      return st === "sent" ? "pending" : st;
    });

    const hasOpenQuote = quoteStatuses.some((st) => !RESOLVED_QUOTE_STATUSES.has(st));
    if (hasOpenQuote) {
      return { effectiveStatus: reqStatus, isActiveRequest: true };
    }
    return {
      effectiveStatus: quoteStatuses[0] || "rejected",
      isActiveRequest: false,
    };
  }

  return { effectiveStatus: reqStatus, isActiveRequest: true };
};

const evaluateRequestsEditability = async (requests) => {
  const list = Array.isArray(requests) ? requests : [requests].filter(Boolean);
  if (list.length === 0) return [];

  const objectIds = list
    .map((r) => r._id)
    .filter((id) => id && mongoose.Types.ObjectId.isValid(id));

  const [quotes, auditedRecordIds] = await Promise.all([
    objectIds.length > 0
      ? Quotation.find({ request: { $in: objectIds } })
          .select("_id request status validUntil createdAt")
          .sort({ createdAt: -1 })
          .lean()
      : [],
    getRecordKeySetFromAuditLogs(list),
  ]);

  const quotesByRequestId = new Map();
  const quoteIds = [];
  for (const quote of quotes) {
    const reqKey = String(quote.request);
    if (!quotesByRequestId.has(reqKey)) {
      quotesByRequestId.set(reqKey, []);
    }
    quotesByRequestId.get(reqKey).push(quote);
    quoteIds.push(quote._id);
  }

  const bookings =
    quoteIds.length > 0 && mongoose.connection?.db
      ? await mongoose.connection.db
          .collection("bookings")
          .find({ quotation: { $in: quoteIds } })
          .project({ _id: 1, quotation: 1, status: 1 })
          .toArray()
      : [];

  const bookingsByQuoteId = new Map();
  for (const booking of bookings) {
    const qKey = String(booking.quotation);
    if (!bookingsByQuoteId.has(qKey)) {
      bookingsByQuoteId.set(qKey, []);
    }
    bookingsByQuoteId.get(qKey).push(booking);
  }

  const now = new Date();

  return list.map((reqDoc) => {
    const plain = reqDoc.toObject ? reqDoc.toObject() : { ...reqDoc };
    const idStr = plain._id ? String(plain._id) : "";
    const normalizedStatus = normalizeStatus(plain.status || "submitted");
    const reqQuotes = idStr ? quotesByRequestId.get(idStr) || [] : [];
    const reqBookings = reqQuotes.flatMap(
      (q) => bookingsByQuoteId.get(String(q._id)) || []
    );

    const hasQuoted = reqQuotes.length > 0;
    const hasAudit = Boolean(
      (idStr && auditedRecordIds.has(idStr)) ||
        (plain.requestId && auditedRecordIds.has(plain.requestId))
    );
    const hasTimestamp = Boolean(plain.firstAdminActionAt);

    const isCustomerCancelled =
      normalizedStatus === "cancelled" &&
      !hasQuoted &&
      !hasAudit &&
      !hasTimestamp &&
      (plain.cancelledBy === "customer" ||
        /^cancelled by customer$/i.test(String(plain.cancellationReason || "").trim()));

    const statusMovedByAdmin =
      normalizedStatus !== "submitted" && !isCustomerCancelled;

    const hasAdminAction = Boolean(
      hasTimestamp || hasQuoted || hasAudit || statusMovedByAdmin
    );

    const canEdit =
      normalizedStatus === "submitted" &&
      !hasTimestamp &&
      !hasQuoted &&
      !hasAudit;

    let editLockReason = "";
    if (!canEdit) {
      if (hasAdminAction) {
        editLockReason =
          "Editing is locked because the admin has already taken action on this request.";
      } else if (normalizedStatus === "cancelled") {
        editLockReason = "Cancelled service requests cannot be edited.";
      } else {
        editLockReason = "This service request can no longer be edited.";
      }
    }

    const { effectiveStatus, isActiveRequest } = resolveRequestLifecycle(
      plain.status,
      reqQuotes,
      reqBookings,
      now
    );

    const isConvertedToBooking =
      reqBookings.length > 0 ||
      CONVERTED_TO_BOOKING_REQUEST_STATUSES.has(normalizedStatus);

    return {
      ...plain,
      canEdit,
      hasAdminAction,
      editLockReason,
      effectiveStatus,
      isActiveRequest,
      isConvertedToBooking,
      isCompleted: effectiveStatus === "completed",
    };
  });
};

const evaluateRequestEditability = async (request) => {
  const [serialized] = await evaluateRequestsEditability([request]);
  return serialized;
};

const findActiveDuplicateServiceRequest = async (
  customerId,
  serviceId,
  { excludeRequestId = null } = {}
) => {
  const query = {
    customer: customerId,
    service: serviceId,
    status: { $nin: ["completed", "cancelled", "Completed", "Cancelled"] },
  };

  if (excludeRequestId) {
    query._id = { $ne: excludeRequestId };
  }

  const candidates = await ServiceRequest.find(query)
    .populate("service", "name")
    .sort({ createdAt: -1 })
    .lean();

  if (candidates.length === 0) return null;

  const evaluated = await evaluateRequestsEditability(candidates);
  return evaluated.find((item) => item.isActiveRequest) || null;
};

const buildDuplicateRequestErrorPayload = (blockingRequest) => {
  const ref =
    blockingRequest.requestId || String(blockingRequest._id).slice(-8);
  return {
    success: false,
    code: "DUPLICATE_ACTIVE_SERVICE_REQUEST",
    blockingRequest: {
      _id: blockingRequest._id,
      requestId: blockingRequest.requestId,
      status: blockingRequest.status,
      effectiveStatus: blockingRequest.effectiveStatus,
      serviceName: blockingRequest.service?.name || "",
    },
    message: `You already have an active request (${ref}) for this service that is still pending or in progress. You can submit a new request once the previous request is completed.`,
  };
};

const parseRetainedImages = (rawExisting, currentImages) => {
  const allowed = new Set(Array.isArray(currentImages) ? currentImages : []);
  if (rawExisting === undefined) {
    return Array.from(allowed);
  }

  let parsed = [];
  if (Array.isArray(rawExisting)) {
    parsed = rawExisting;
  } else if (typeof rawExisting === "string") {
    const trimmed = rawExisting.trim();
    if (!trimmed || trimmed === "[]") {
      return [];
    }
    if (trimmed.startsWith("[")) {
      try {
        const json = JSON.parse(trimmed);
        if (!Array.isArray(json)) return null;
        parsed = json;
      } catch {
        return null;
      }
    } else {
      parsed = [trimmed];
    }
  } else {
    return null;
  }

  const retained = [];
  for (const entry of parsed) {
    if (typeof entry !== "string") continue;
    const val = entry.trim();
    if (val && allowed.has(val) && !retained.includes(val)) {
      retained.push(val);
    }
  }

  return retained;
};

const convertUploadedFilesToDataUrls = (files) =>
  files.map((file) => {
    const mimeType =
      file.mimetype === "image/jpg" ? "image/jpeg" : file.mimetype || "image/jpeg";
    return `data:${mimeType};base64,${file.buffer.toString("base64")}`;
  });

const createRequest = async (req, res) => {
  try {
    const {
      serviceId,
      preferredDate,
      preferredTime,
      address,
      description,
      images,
    } = req.body || {};

    const trimmedTime = typeof preferredTime === "string" ? preferredTime.trim() : "";
    const trimmedAddress = typeof address === "string" ? address.trim() : "";
    const trimmedDescription = typeof description === "string" ? description.trim() : "";

    if (
      !serviceId ||
      !preferredDate ||
      !trimmedTime ||
      !trimmedAddress ||
      !trimmedDescription
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Service, preferred date, preferred time, address and description are required.",
      });
    }

    if (trimmedDescription.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Description cannot exceed 2000 characters.",
      });
    }

    const serviceCheck = await validateAndFindActiveService(serviceId);
    if (serviceCheck.errorStatus) {
      return res.status(serviceCheck.errorStatus).json({
        success: false,
        message: serviceCheck.errorMessage,
      });
    }

    const scheduleCheck = validatePreferredSchedule(preferredDate, trimmedTime);
    if (!scheduleCheck.valid) {
      return res.status(400).json({
        success: false,
        field: scheduleCheck.field,
        message: scheduleCheck.message,
      });
    }

    const blockingRequest = await findActiveDuplicateServiceRequest(
      req.user._id,
      serviceId
    );
    if (blockingRequest) {
      return res.status(409).json(buildDuplicateRequestErrorPayload(blockingRequest));
    }

    const requestId = await getNextId("serviceRequest", "REQ");

    let requestImages = [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      if (req.files.length > MAX_REQUEST_PHOTOS) {
        return res.status(400).json({
          success: false,
          message: `You can attach a maximum of ${MAX_REQUEST_PHOTOS} photos.`,
        });
      }
      const totalBytes = req.files.reduce((sum, file) => sum + (file.size || file.buffer?.length || 0), 0);
      if (totalBytes > MAX_TOTAL_PHOTO_BYTES) {
        return res.status(400).json({
          success: false,
          message: "Combined uploaded photo size cannot exceed 10MB.",
        });
      }
      for (const file of req.files) {
        if (!hasValidImageSignature(file.buffer, file.mimetype)) {
          return res.status(400).json({
            success: false,
            message: "Uploaded file content is not a valid JPG, PNG, or WEBP image.",
          });
        }
      }
      requestImages = convertUploadedFilesToDataUrls(req.files);
    } else if (images) {
      const rawImages = Array.isArray(images) ? images : [images];
      requestImages = rawImages
        .map((img) => (typeof img === "string" ? img.trim() : ""))
        .filter((img) =>
          Boolean(img) && isSafeHttpOrDataImageUrl(img, { allowDataImage: true })
        )
        .slice(0, MAX_REQUEST_PHOTOS);
      const combinedChars = requestImages.reduce((sum, img) => sum + img.length, 0);
      if (combinedChars > MAX_STORED_IMAGES_BYTES) {
        return res.status(400).json({
          success: false,
          message: "Combined photo size exceeds the maximum allowed storage limit.",
        });
      }
    }

    const serviceRequest = await ServiceRequest.create({
      requestId,
      customer: req.user._id,
      service: serviceId,
      preferredDate: scheduleCheck.date,
      preferredTime: scheduleCheck.time,
      address: trimmedAddress,
      description: trimmedDescription,
      images: requestImages,
    });

    const populatedRequest = await populateCustomerRequest(
      ServiceRequest.findById(serviceRequest._id)
    );
    const serialized = await evaluateRequestEditability(populatedRequest);

    return res.status(201).json({
      success: true,
      message: "Service request created successfully.",
      request: serialized,
    });
  } catch (error) {
    console.error("Create request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create service request.",
    });
  }
};

const getMyRequests = async (req, res) => {
  try {
    const includeCancelled = req.query.includeCancelled === "true";
    const includeConverted = req.query.includeConverted === "true";
    const filter = {
      customer: req.user._id,
      ...(includeCancelled ? {} : { status: { $not: /^cancelled$/i } }),
    };

    const rawRequests = await ServiceRequest.find(filter)
      .populate(
        "service",
        "name category price duration image"
      )
      .sort({
        createdAt: -1,
      });

    const evaluatedRequests = await evaluateRequestsEditability(rawRequests);
    const requests = includeConverted
      ? evaluatedRequests
      : evaluatedRequests.filter((item) => !item.isConvertedToBooking);

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Get customer requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve service requests.",
    });
  }
};

const getRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID.",
      });
    }

    const rawRequest = await populateCustomerRequest(
      ServiceRequest.findOne({
        _id: id,
        customer: req.user._id,
      })
    );

    if (!rawRequest) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    const request = await evaluateRequestEditability(rawRequest);

    if (req.user?.role === "customer") {
      await markActivityNotificationsRead(
        req.user._id,
        `/customer/requests/${rawRequest._id}`
      );
    }

    return res.status(200).json({
      success: true,
      request,
    });
  } catch (error) {
    console.error("Get request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve service request.",
    });
  }
};

const updateRequest = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID.",
      });
    }

    const existingRequest = await ServiceRequest.findOne({
      _id: id,
      customer: req.user._id,
    });

    if (!existingRequest) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    const editability = await evaluateRequestEditability(existingRequest);
    if (!editability.canEdit) {
      return res.status(editability.hasAdminAction ? 403 : 400).json({
        success: false,
        code: editability.hasAdminAction
          ? "REQUEST_LOCKED_BY_ADMIN"
          : "REQUEST_NOT_EDITABLE",
        hasAdminAction: editability.hasAdminAction,
        canEdit: false,
        message: editability.editLockReason,
      });
    }

    const updateFields = {
      lastEditedByCustomerAt: new Date(),
    };

      const body = req.body || {};

      if (body.serviceId !== undefined) {
      const serviceCheck = await validateAndFindActiveService(body.serviceId);
      if (serviceCheck.errorStatus) {
        return res.status(serviceCheck.errorStatus).json({
          success: false,
          message: serviceCheck.errorMessage,
        });
      }
      if (String(body.serviceId) !== String(existingRequest.service)) {
        const blockingRequest = await findActiveDuplicateServiceRequest(
          req.user._id,
          body.serviceId,
          { excludeRequestId: existingRequest._id }
        );
        if (blockingRequest) {
          return res
            .status(409)
            .json(buildDuplicateRequestErrorPayload(blockingRequest));
        }
      }
      updateFields.service = body.serviceId;
    }

    if (
      body.preferredDate !== undefined ||
      body.preferredTime !== undefined
    ) {
      const nextDateInput =
        body.preferredDate !== undefined
          ? body.preferredDate
          : existingRequest.preferredDate;
      const nextTimeInput =
        body.preferredTime !== undefined
          ? body.preferredTime
          : existingRequest.preferredTime;

      const scheduleCheck = validatePreferredSchedule(nextDateInput, nextTimeInput, {
        existingDate: existingRequest.preferredDate,
        existingTime: existingRequest.preferredTime,
      });
      if (!scheduleCheck.valid) {
        return res.status(400).json({
          success: false,
          field: scheduleCheck.field,
          message: scheduleCheck.message,
        });
      }

      if (body.preferredDate !== undefined) {
        updateFields.preferredDate = scheduleCheck.date;
      }
      if (body.preferredTime !== undefined) {
        updateFields.preferredTime = scheduleCheck.time;
      }
    }

    if (body.address !== undefined) {
      const trimmedAddress =
        typeof body.address === "string" ? body.address.trim() : "";
      if (!trimmedAddress) {
        return res.status(400).json({
          success: false,
          message: "Service address is required.",
        });
      }
      updateFields.address = trimmedAddress;
    }

    if (body.description !== undefined) {
      const trimmedDescription =
        typeof body.description === "string" ? body.description.trim() : "";
      if (!trimmedDescription) {
        return res.status(400).json({
          success: false,
          message: "Description is required.",
        });
      }
      if (trimmedDescription.length > 2000) {
        return res.status(400).json({
          success: false,
          message: "Description cannot exceed 2000 characters.",
        });
      }
      updateFields.description = trimmedDescription;
    }

    const uploadedFiles = Array.isArray(req.files) ? req.files : [];
    const hasExplicitExisting = body.existingImages !== undefined;

    if (uploadedFiles.length > 0 || hasExplicitExisting) {
      const retainedImages = parseRetainedImages(
        body.existingImages,
        existingRequest.images
      );
      if (retainedImages === null) {
        return res.status(400).json({
          success: false,
          message: "Invalid existing photos selection.",
        });
      }

      if (retainedImages.length + uploadedFiles.length > MAX_REQUEST_PHOTOS) {
        return res.status(400).json({
          success: false,
          message: `You can attach a maximum of ${MAX_REQUEST_PHOTOS} photos per request.`,
        });
      }

      if (uploadedFiles.length > 0) {
        const totalUploadedBytes = uploadedFiles.reduce(
          (sum, file) => sum + (file.size || file.buffer?.length || 0),
          0
        );
        if (totalUploadedBytes > MAX_TOTAL_PHOTO_BYTES) {
          return res.status(400).json({
            success: false,
            message: "Combined uploaded photo size cannot exceed 10MB.",
          });
        }
        for (const file of uploadedFiles) {
          if (!hasValidImageSignature(file.buffer, file.mimetype)) {
            return res.status(400).json({
              success: false,
              message: "Uploaded file content is not a valid JPG, PNG, or WEBP image.",
            });
          }
        }
      }

      const newDataUrls = convertUploadedFilesToDataUrls(uploadedFiles);
      const nextImages = [...retainedImages, ...newDataUrls];
      const combinedChars = nextImages.reduce((sum, img) => sum + String(img).length, 0);
      if (combinedChars > MAX_STORED_IMAGES_BYTES) {
        return res.status(400).json({
          success: false,
          message: "Combined photo size exceeds the maximum allowed storage limit.",
        });
      }

      updateFields.images = nextImages;
    } else if (body.images !== undefined) {
      const rawImages = Array.isArray(body.images)
        ? body.images
        : [body.images];
      const nextImages = rawImages
        .map((img) => (typeof img === "string" ? img.trim() : ""))
        .filter((img) =>
          Boolean(img) && isSafeHttpOrDataImageUrl(img, { allowDataImage: true })
        );
      if (nextImages.length > MAX_REQUEST_PHOTOS) {
        return res.status(400).json({
          success: false,
          message: `You can attach a maximum of ${MAX_REQUEST_PHOTOS} photos per request.`,
        });
      }
      const combinedChars = nextImages.reduce((sum, img) => sum + img.length, 0);
      if (combinedChars > MAX_STORED_IMAGES_BYTES) {
        return res.status(400).json({
          success: false,
          message: "Combined photo size exceeds the maximum allowed storage limit.",
        });
      }
      updateFields.images = nextImages;
    }

    // Enforce atomic guard so concurrent admin action cannot be overwritten mid-flight.
    const updatedDoc = await populateCustomerRequest(
      ServiceRequest.findOneAndUpdate(
        {
          _id: existingRequest._id,
          customer: req.user._id,
          status: "submitted",
          $or: [
            { firstAdminActionAt: null },
            { firstAdminActionAt: { $exists: false } },
          ],
        },
        { $set: updateFields },
        { new: true, runValidators: true }
      )
    );

    if (!updatedDoc) {
      return res.status(403).json({
        success: false,
        code: "REQUEST_LOCKED_BY_ADMIN",
        hasAdminAction: true,
        canEdit: false,
        message:
          "Editing is locked because the admin has already taken action on this request.",
      });
    }

    const request = await evaluateRequestEditability(updatedDoc);

    return res.status(200).json({
      success: true,
      message: "Service request updated successfully.",
      request,
    });
  } catch (error) {
    console.error("Update request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update service request.",
    });
  }
};

const getAllRequests = async (req, res) => {
  try {
    const includeCancelled = req.query.includeCancelled === "true";
    const filter = includeCancelled ? {} : { status: { $not: /^cancelled$/i } };

    const requests = await populateCustomerRequest(ServiceRequest.find(filter))
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Get all requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve service requests.",
    });
  }
};

const getAdminRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID.",
      });
    }

    const request = await populateCustomerRequest(ServiceRequest.findById(id));

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    return res.status(200).json({
      success: true,
      request,
    });
  } catch (error) {
    console.error("Get admin request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve service request.",
    });
  }
};

const updateRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID.",
      });
    }

    const allowed = [
      "submitted",
      "under_review",
      "quotation_sent",
      "accepted",
      "booking_confirmed",
      "in_progress",
      "completed",
      "cancelled",
    ];

    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request status.",
      });
    }

    const existingRequest = await ServiceRequest.findById(id);

    if (!existingRequest) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    existingRequest.status = status;
    if (!existingRequest.firstAdminActionAt) {
      existingRequest.firstAdminActionAt = new Date();
    }
    if (status === "cancelled" && !existingRequest.cancelledBy) {
      existingRequest.cancelledBy = "admin";
    }
    await existingRequest.save();

    const request = await populateCustomerRequest(
      ServiceRequest.findById(existingRequest._id)
    );

    // Sync linked booking status when request is marked completed (invoices are generated by the admin server)
    if (status === "completed") {
      try {
        const Booking = mongoose.model("Booking");

        const quote = await Quotation.findOne({
          request: request._id,
          status: "accepted",
        }).sort({ respondedAt: -1, createdAt: -1 });
        if (quote) {
          const booking = await Booking.findOne({ quotation: quote._id });
          if (booking) {
            booking.status = "completed";
            booking.completedAt = new Date();
            await booking.save();
          }
        }
      } catch (syncErr) {
        console.error("Sync booking completion on request completion error:", syncErr);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Request status updated.",
      request,
    });
  } catch (error) {
    console.error("Update request status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update request status.",
    });
  }
};

const cancelRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID.",
      });
    }

    const request = await ServiceRequest.findOne({
      _id: id,
      customer: req.user._id,
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    const nonCancellableStatuses = [
      "accepted",
      "booking_confirmed",
      "in_progress",
      "completed",
      "cancelled",
    ];

    if (
      nonCancellableStatuses.includes(
        normalizeStatus(request.status)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: `Request cannot be cancelled when status is "${request.status}".`,
      });
    }

    request.status = "cancelled";
    request.cancellationReason =
      typeof reason === "string" ? reason.trim() : "";
    request.cancelledBy = "customer";

    await request.save();

    const populated = await populateCustomerRequest(
      ServiceRequest.findById(request._id)
    );
    const serialized = await evaluateRequestEditability(populated);

    return res.status(200).json({
      success: true,
      message: "Service request cancelled successfully.",
      request: serialized,
    });
  } catch (error) {
    console.error("Cancel request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel service request.",
    });
  }
};

module.exports = {
  createRequest,
  getMyRequests,
  getRequestById,
  updateRequest,
  getAllRequests,
  getAdminRequestById,
  updateRequestStatus,
  cancelRequest,
};