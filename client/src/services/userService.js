import api from "./api";

export const getUsers = (params) => api.get("/admin/users", { params });
export const createEmployee = (data) => api.post("/admin/users/employee", data);
export const updateEmployeeSkills = (id, skills) =>
  api.patch(`/admin/users/${id}/skills`, { skills });
export const toggleUserStatus = (id) => api.patch(`/admin/users/${id}/status`);