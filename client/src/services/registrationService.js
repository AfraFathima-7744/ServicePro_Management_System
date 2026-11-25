import api from "./api";

export const getRegistrations = (status) =>
  api.get("/admin/registrations", { params: status ? { status } : {} });
export const approveRegistration = (id, skills) =>
  api.patch(`/admin/registrations/${id}/approve`, { skills });
export const rejectRegistration = (id, reason) =>
  api.patch(`/admin/registrations/${id}/reject`, { reason });
export const getRegistrationImage = (id, kind) =>
  api.get(`/admin/registrations/${id}/image/${kind}`, { responseType: "blob" });