import api from "./api";

export const getTemplates = () => api.get("/admin/checklist-templates");
export const createTemplate = (data) => api.post("/admin/checklist-templates", data);
export const updateTemplate = (id, data) =>
  api.put(`/admin/checklist-templates/${id}`, data);