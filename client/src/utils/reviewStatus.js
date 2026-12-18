export const resolveReviewService = (review) =>
  review?.service || review?.booking?.service || null;

export const resolveReviewEmployee = (review) =>
  review?.employee || review?.booking?.employee || null;

export const getEmployeeDisplayName = (employee) => {
  if (!employee) return "";
  return `${employee.firstName || ""} ${employee.lastName || ""}`.trim();
};

export const getReviewBookingId = (booking) => {
  if (!booking) return "";
  if (typeof booking === "object") {
    return booking._id ? String(booking._id) : "";
  }
  return String(booking);
};

export const getReviewBookingRef = (booking) => {
  if (!booking) return "";
  if (typeof booking === "object") {
    return (
      booking.bookingId ||
      (booking._id ? String(booking._id).slice(-8).toUpperCase() : "")
    );
  }
  return String(booking).slice(-8).toUpperCase();
};

export const getReviewStatusMeta = (status) => {
  const normalized = String(status || "").trim().toLowerCase();

  if (normalized === "approved") {
    return {
      label: "Approved & Live",
      className:
        "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40",
    };
  }

  if (normalized === "rejected") {
    return {
      label: "Rejected",
      className:
        "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-800/40",
    };
  }

  return {
    label: "Pending Approval",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40",
  };
};
