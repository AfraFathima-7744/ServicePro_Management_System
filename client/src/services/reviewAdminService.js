import api from "./api";

export const getAdminReviews = (params) => api.get("/admin/reviews", { params });
export const setReviewStatus = (id, status, note) =>
  api.patch(`/admin/reviews/${id}/status`, { status, note });
export const setReviewFeatured = (id, featured) =>
  api.patch(`/admin/reviews/${id}/feature`, { featured });