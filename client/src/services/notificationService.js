import api from "./api";

export const getNotifications = () => api.get("/admin/notifications");
export const markRead = (id) => api.patch(`/admin/notifications/${id}/read`);
export const markAllRead = () => api.patch("/admin/notifications/read-all");