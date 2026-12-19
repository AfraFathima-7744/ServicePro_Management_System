import api from "./api";

export const getDashboard = () => api.get("/admin/reports/dashboard");
export const getReport = (type) => api.get(`/admin/reports/${type}`);