import api from "./api";

export const getQuotations = (params) => api.get("/admin/quotations", { params });
export const createQuotation = (data) => api.post("/admin/quotations", data);
export const updateQuotation = (id, data) => api.put(`/admin/quotations/${id}`, data);
export const sendQuotation = (id) => api.patch(`/admin/quotations/${id}/send`);