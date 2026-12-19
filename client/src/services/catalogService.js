import api from "./api";

export const getCategoriesAdmin = () => api.get("/categories/admin/all");
export const createCategory = (data) => api.post("/categories/admin", data);
export const updateCategory = (id, data) => api.put(`/categories/admin/${id}`, data);

export const getServicesAdmin = () => api.get("/services/admin/all");
export const createService = (data) => api.post("/services/admin", data);
export const updateService = (id, data) => api.put(`/services/admin/${id}`, data);
export const toggleServiceStatus = (id) => api.patch(`/services/admin/${id}/status`);