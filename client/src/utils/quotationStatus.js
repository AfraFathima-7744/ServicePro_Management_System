export const isQuotationExpired = (validUntil) => {
  if (!validUntil) {
    return false;
  }

  const expiryDate = new Date(validUntil);
  const today = new Date();

  // Compare only dates
  expiryDate.setHours(23, 59, 59, 999);

  return today > expiryDate;
};

const CONVERTED_REQUEST_STATUSES = new Set([
  "booking_confirmed",
  "in_progress",
  "completed",
]);

const normalizeQuotationStatusKey = (status) =>
  String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

export const isVisibleCustomerQuotation = (quotation) => {
  if (!quotation || quotation.isConvertedToBooking) return false;
  if (normalizeQuotationStatusKey(quotation.status) === "accepted") {
    return false;
  }
  const reqStatus = normalizeQuotationStatusKey(quotation.request?.status);
  return !CONVERTED_REQUEST_STATUSES.has(reqStatus);
};

export const getQuotationStatus = (
  status,
  validUntil
) => {
  const normalized = normalizeQuotationStatusKey(status);

  if (normalized === "accepted") {
    return "accepted";
  }

  if (normalized === "rejected") {
    return "rejected";
  }

  if (isQuotationExpired(validUntil)) {
    return "expired";
  }

  return "pending";
};