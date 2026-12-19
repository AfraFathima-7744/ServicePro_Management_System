import api from "./api";

let pendingFetch = null;
const pendingActivitySyncs = new Map();

export const normalizeCustomerActivityPath = (rawPath) => {
  if (!rawPath || typeof rawPath !== "string") return "";
  let cleaned = rawPath.trim();
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      cleaned = new URL(cleaned).pathname;
    } catch {
      // Keep original string if URL parsing fails
    }
  }
  cleaned = cleaned.split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase();
  cleaned = cleaned.replace(/^(\/customer\/requests\/[^/]+)\/edit$/, "$1");
  cleaned = cleaned.replace(/^(\/customer\/quotations\/[^/]+)\/respond$/, "$1");
  return cleaned;
};

const isAutoReadCustomerRoute = (pathname) => {
  const normalized = normalizeCustomerActivityPath(pathname);
  return (
    Boolean(normalized) &&
    normalized.startsWith("/customer/") &&
    normalized !== "/customer/dashboard"
  );
};

export const notifyNotificationsChanged = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("servicepro:notifications-refresh"));
  }
};

const getMyNotifications = async () => {
  if (!pendingFetch) {
    pendingFetch = api
      .get("/notifications/my")
      .then((response) => response.data)
      .finally(() => {
        pendingFetch = null;
      });
  }
  return pendingFetch;
};

const markNotificationsReadByActivity = async (path) => {
  const normalized = normalizeCustomerActivityPath(path);
  if (!normalized) return getMyNotifications();

  if (!pendingActivitySyncs.has(normalized)) {
    const req = api
      .patch("/notifications/read-by-activity", { path: normalized })
      .then((response) => response.data)
      .finally(() => {
        pendingActivitySyncs.delete(normalized);
      });
    pendingActivitySyncs.set(normalized, req);
  }

  return pendingActivitySyncs.get(normalized);
};

export const syncNotificationsForActivity = async (pathname) => {
  if (isAutoReadCustomerRoute(pathname)) {
    return markNotificationsReadByActivity(pathname);
  }
  return getMyNotifications();
};

export const markNotificationAsRead = async (notificationId) => {
  const response = await api.patch(
    `/notifications/${encodeURIComponent(notificationId)}/read`
  );
  return response.data;
};

export const markAllNotificationsAsRead = async () => {
  const response = await api.patch("/notifications/read-all");
  return response.data;
};

export const dismissNotification = async (notificationId) => {
  const response = await api.delete(
    `/notifications/${encodeURIComponent(notificationId)}`
  );
  return response.data;
};

export const clearSeenNotifications = async () => {
  const response = await api.delete("/notifications/seen");
  return response.data;
};

// Admin portal
export const getNotifications = () => api.get("/admin/notifications");
export const markRead = (id) => api.patch(`/admin/notifications/${id}/read`);
export const markAllRead = () => api.patch("/admin/notifications/read-all");
