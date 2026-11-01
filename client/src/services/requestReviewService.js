import api from "./api";

export const getRequests = (params) => api.get("/admin/requests", { params });
export const updateRequestStatus = (id, data) =>
  api.patch(`/admin/requests/${id}/status`, data);