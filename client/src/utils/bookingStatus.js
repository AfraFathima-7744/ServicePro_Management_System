export const bookingStatuses = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  ASSIGNED: "assigned",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

export const normalizeBookingStatus = (status) => {
  if (!status) return "pending";
  const s = String(status).trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (s === "in_progress" || s === "inprogress") return "in_progress";
  if (s === "employee_assigned") return "assigned";
  return s;
};

export const getBookingStatusLabel = (status) => {
  const norm = normalizeBookingStatus(status);
  const labels = {
    pending: "Pending",
    confirmed: "Confirmed",
    assigned: "Employee Assigned",
    in_progress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return labels[norm] || "Pending";
};