import api from "./api";

export const getBookings = (params) => api.get("/admin/bookings", { params });
export const scheduleBooking = (id, data) => api.patch(`/admin/bookings/${id}/schedule`, data);
export const assignEmployee = (id, employeeId) =>
  api.patch(`/admin/bookings/${id}/assign`, { employeeId });
export const reassignEmployee = (id, employeeId) =>
  api.patch(`/admin/bookings/${id}/reassign`, { employeeId });
export const cancelBooking = (id, reason) => api.patch(`/admin/bookings/${id}/cancel`, { reason });