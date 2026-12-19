import api from "./api";

export const getBookingProgress = (id) => api.get(`/admin/booking-progress/${id}`);

export const getProgressPhoto = (bookingId, photoId) =>
  api.get(`/admin/booking-progress/${bookingId}/photo/${photoId}`, { responseType: "blob" });

export const getDeclinedJobs = () => api.get("/admin/booking-progress/declined");