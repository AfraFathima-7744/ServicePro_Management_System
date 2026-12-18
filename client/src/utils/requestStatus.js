const HIDDEN_CUSTOMER_REQUEST_STATUSES = new Set([
  "cancelled",
  "booking_confirmed",
  "in_progress",
  "completed",
]);

const normalizeRequestStatusKey = (status) =>
  String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

export const isVisibleCustomerRequest = (request) => {
  if (!request || request.isConvertedToBooking) return false;
  return !HIDDEN_CUSTOMER_REQUEST_STATUSES.has(
    normalizeRequestStatusKey(request.status)
  );
};

export const getStatusLabel = (status) => {
  const labels = {
    submitted: "Submitted",
    under_review: "Under Review",
    quotation_sent: "Quotation Sent",
    accepted: "Accepted",
    booking_confirmed: "Booking Confirmed",
    in_progress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return labels[status] || "Unknown";
};