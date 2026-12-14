import api from "./api";
import { notifyNotificationsChanged } from "./notificationService";

export const createRequest = async (requestData) => {
  const isFormData = typeof FormData !== "undefined" && requestData instanceof FormData;
  const response = await api.post("/requests", requestData, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : {},
  });
  notifyNotificationsChanged();
  return response.data;
};

export const getMyRequests = async () => {
  const response = await api.get("/requests/my");
  return response.data;
};

export const getRequestById = async (requestId) => {
  const response = await api.get(`/requests/${requestId}`);
  return response.data;
};

export const updateRequest = async (requestId, requestData) => {
  const isFormData = typeof FormData !== "undefined" && requestData instanceof FormData;
  const response = await api.put(`/requests/${requestId}`, requestData, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : {},
  });
  notifyNotificationsChanged();
  return response.data;
};

export const cancelRequest = async (requestId, reason) => {
  const response = await api.patch(`/requests/${requestId}/cancel`, {
    reason,
  });
  notifyNotificationsChanged();
  return response.data;
};
