import api from "./api";

export const getInvoices = (params) => api.get("/admin/invoices", { params });
export const getInvoice = (id) => api.get(`/admin/invoices/${id}`);
export const recordPayment = (id, data) => api.post(`/admin/invoices/${id}/payments`, data);