import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import {
  clearSeenNotifications,
  dismissNotification,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  normalizeCustomerActivityPath,
  syncNotificationsForActivity,
} from "../../services/notificationService";

const getNotificationTimestamp = (item) => {
  const ts = new Date(item?.createdAt || 0).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

const sortNewestFirst = (items) =>
  [...items].sort((a, b) => {
    const timeDiff = getNotificationTimestamp(b) - getNotificationTimestamp(a);
    if (timeDiff !== 0) return timeDiff;
    return String(b?.id || "").localeCompare(String(a?.id || ""));
  });

const formatRelativeTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
};

const getItemVisuals = (item) => {
  if (item.kind === "action") {
    return {
      icon: Zap,
      iconClass:
        "bg-amber-50 text-amber-600 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800/50",
      badgeClass:
        "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    };
  }
  if (item.kind === "message") {
    return {
      icon: item.severity === "warning" ? AlertCircle : MessageSquare,
      iconClass:
        item.severity === "warning"
          ? "bg-rose-50 text-rose-600 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800/50"
          : "bg-indigo-50 text-indigo-600 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-400 dark:border-indigo-800/50",
      badgeClass:
        item.severity === "warning"
          ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
          : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
    };
  }
  if (item.severity === "success") {
    return {
      icon: CheckCircle2,
      iconClass:
        "bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/50",
      badgeClass:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    };
  }
  if (item.severity === "warning") {
    return {
      icon: AlertCircle,
      iconClass:
        "bg-rose-50 text-rose-600 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800/50",
      badgeClass:
        "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
    };
  }
  return {
    icon: Bell,
    iconClass:
      "bg-blue-50 text-blue-600 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800/50",
    badgeClass:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  };
};

const NotificationBell = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyMarkAll, setBusyMarkAll] = useState(false);
  const [busyClearSeen, setBusyClearSeen] = useState(false);
  const [error, setError] = useState("");

  const isCustomer = user?.role === "customer";
  const normalizedPathname = useMemo(
    () => normalizeCustomerActivityPath(location.pathname),
    [location.pathname]
  );

  const effectiveNotifications = useMemo(() => {
    if (!normalizedPathname) return notifications;
    return notifications.map((item) =>
      !item.read && normalizeCustomerActivityPath(item.link) === normalizedPathname
        ? { ...item, read: true }
        : item
    );
  }, [notifications, normalizedPathname]);

  const counts = useMemo(
    () => ({
      all: effectiveNotifications.length,
      unread: effectiveNotifications.filter((n) => !n.read).length,
      action: effectiveNotifications.filter((n) => n.kind === "action").length,
      unreadAction: effectiveNotifications.filter(
        (n) => n.kind === "action" && !n.read
      ).length,
      notice: effectiveNotifications.filter((n) => n.kind === "notice").length,
      message: effectiveNotifications.filter((n) => n.kind === "message").length,
    }),
    [effectiveNotifications]
  );

  const seenCount = Math.max(0, effectiveNotifications.length - counts.unread);

  const applyPayload = useCallback((data, activePath = "") => {
    const normalizedTarget = normalizeCustomerActivityPath(activePath);
    const list = Array.isArray(data?.notifications)
      ? sortNewestFirst(
          data.notifications.map((item) =>
            normalizedTarget &&
            normalizeCustomerActivityPath(item.link) === normalizedTarget
              ? { ...item, read: true }
              : item
          )
        )
      : [];
    setNotifications(list);
    setError("");
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!isCustomer) return;
    try {
      setLoading(true);
      setError("");
      const data = await syncNotificationsForActivity(location.pathname);
      applyPayload(data, location.pathname);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [isCustomer, location.pathname, applyPayload]);

  useEffect(() => {
    if (!isCustomer) return undefined;
    let active = true;

    syncNotificationsForActivity(location.pathname)
      .then((data) => {
        if (active) applyPayload(data, location.pathname);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || "Unable to load notifications.");
        }
      });
    return () => {
      active = false;
    };
  }, [isCustomer, location.pathname, applyPayload]);

  useEffect(() => {
    if (!isCustomer) return undefined;
    const onRefreshEvent = () => fetchNotifications();
    const interval = setInterval(fetchNotifications, 45_000);
    window.addEventListener("servicepro:notifications-refresh", onRefreshEvent);
    return () => {
      clearInterval(interval);
      window.removeEventListener("servicepro:notifications-refresh", onRefreshEvent);
    };
  }, [isCustomer, fetchNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const filteredItems = useMemo(() => {
    let subset = effectiveNotifications;
    if (activeTab === "action") {
      subset = effectiveNotifications.filter((n) => n.kind === "action");
    } else if (activeTab === "notice") {
      subset = effectiveNotifications.filter((n) => n.kind === "notice");
    } else if (activeTab === "message") {
      subset = effectiveNotifications.filter((n) => n.kind === "message");
    }
    return sortNewestFirst(subset);
  }, [activeTab, effectiveNotifications]);

  if (!isCustomer) return null;

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        fetchNotifications();
      }
      return next;
    });
  };

  const handleMarkOneRead = async (event, item) => {
    event.stopPropagation();
    if (item.read) return;

    const updated = notifications.map((n) =>
      n.id === item.id ? { ...n, read: true } : n
    );
    setNotifications(updated);

    try {
      await markNotificationAsRead(item.id);
      window.dispatchEvent(new Event("servicepro:notifications-refresh"));
    } catch {
      // Keep optimistic state responsive; next sync reconciles.
    }
  };

  const handleItemNavigate = async (item) => {
    if (!item.read) {
      const updated = notifications.map((n) =>
        n.id === item.id ? { ...n, read: true } : n
      );
      setNotifications(updated);
      markNotificationAsRead(item.id)
        .then(() => {
          window.dispatchEvent(new Event("servicepro:notifications-refresh"));
        })
        .catch(() => {});
    }
    setOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (counts.unread === 0 || busyMarkAll) return;
    setBusyMarkAll(true);
    const previous = notifications;
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);

    try {
      await markAllNotificationsAsRead();
      window.dispatchEvent(new Event("servicepro:notifications-refresh"));
    } catch {
      setNotifications(previous);
      toast.error("Failed to mark all notifications as seen.");
    } finally {
      setBusyMarkAll(false);
    }
  };

  const handleRemoveOne = async (event, item) => {
    event.stopPropagation();
    const updated = notifications.filter((n) => n.id !== item.id);
    setNotifications(updated);

    try {
      await dismissNotification(item.id);
      window.dispatchEvent(new Event("servicepro:notifications-refresh"));
    } catch {
      // Keep optimistic state responsive; next sync reconciles.
    }
  };

  const handleClearSeen = async () => {
    if (seenCount === 0 || busyClearSeen) return;
    setBusyClearSeen(true);
    const previous = notifications;
    const updated = notifications.filter((n) => !n.read);
    setNotifications(updated);

    try {
      await clearSeenNotifications();
      window.dispatchEvent(new Event("servicepro:notifications-refresh"));
    } catch {
      setNotifications(previous);
      toast.error("Failed to remove seen notifications.");
    } finally {
      setBusyClearSeen(false);
    }
  };

  const tabs = [
    { id: "all", label: "All", count: counts.all },
    { id: "action", label: "Actions", count: counts.action, highlight: counts.unreadAction > 0 },
    { id: "notice", label: "Notices", count: counts.notice },
    { id: "message", label: "Messages", count: counts.message },
  ];

  return (
    <div ref={containerRef} className="relative">
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={handleToggle}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 cursor-pointer active:scale-95 ${
          open
            ? "border-blue-500 bg-blue-50 text-blue-600 shadow-xs ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-400"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-blue-600 shadow-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-blue-400"
        }`}
        aria-label={`Notifications (${counts.unread} unread)`}
        aria-expanded={open}
        title="Notifications, Notices & Actions"
      >
        <Bell size={18} />
        {counts.unread > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 flex min-w-[20px] h-5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white shadow-sm ring-2 ring-white dark:ring-slate-900 ${
              counts.unreadAction > 0 ? "bg-rose-600" : "bg-blue-600"
            }`}
          >
            {counts.unread > 99 ? "99+" : counts.unread}
          </span>
        )}
      </button>

      {/* Dropdown / Popover Panel */}
      {open && (
        <div
          className="fixed inset-x-3 top-20 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 z-50 sm:w-[440px] max-w-[96vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          role="dialog"
          aria-label="Notifications"
        >
          {/* Panel Header */}
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <Bell size={16} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                  Activity & Notices
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {counts.unread > 0
                    ? `${counts.unread} unread • ${counts.unreadAction} action${counts.unreadAction === 1 ? "" : "s"} waiting`
                    : "All notices & actions caught up"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={fetchNotifications}
                disabled={loading}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition cursor-pointer"
                title="Refresh notices"
                aria-label="Refresh notifications"
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              </button>

              {counts.unread > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={busyMarkAll}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-950/50 dark:hover:text-blue-400 transition cursor-pointer"
                  title="Mark all notifications as seen"
                >
                  <CheckCheck size={13} />
                  <span>Mark all seen</span>
                </button>
              )}

              {seenCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearSeen}
                  disabled={busyClearSeen}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 transition cursor-pointer"
                  title="Remove all seen notifications"
                >
                  <Trash2 size={12} />
                  <span>Remove seen</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex sm:hidden h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Close notifications"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 border-b border-slate-200/80 bg-slate-50/80 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-950/50">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                    isActive
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                        isActive
                          ? "bg-white/20 text-white"
                          : tab.highlight
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300"
                          : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Content Area */}
          <div className="max-h-[60vh] overflow-y-auto">
            {error ? (
              <div className="p-6 text-center">
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={fetchNotifications}
                  className="mt-3 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  Retry
                </button>
              </div>
            ) : loading && notifications.length === 0 ? (
              <div className="space-y-2.5 p-3.5">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-20 animate-pulse rounded-xl border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/60"
                  />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="p-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                  <Bell size={22} />
                </div>
                <p className="mt-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                  No {activeTab === "all" ? "notifications" : `${activeTab}s`} right now
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Updates on your requests, quotations, bookings, invoices & reviews will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredItems.map((item) => {
                  const visuals = getItemVisuals(item);
                  const ItemIcon = visuals.icon;

                  return (
                    <div
                      key={item.id}
                      className={`group flex items-start gap-3 p-3.5 transition ${
                        item.read
                          ? "bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/50"
                          : "bg-blue-50/40 hover:bg-blue-50/80 dark:bg-blue-950/20 dark:hover:bg-blue-950/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleItemNavigate(item)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left cursor-pointer"
                      >
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${visuals.iconClass}`}
                        >
                          <ItemIcon size={16} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {!item.read && (
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full bg-blue-600"
                                  title="Unread"
                                />
                              )}
                              <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                                {item.title}
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                          </div>

                          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
                            {item.message}
                          </p>

                          <div className="mt-2 flex items-center gap-1.5 min-w-0">
                            {item.statusLabel && (
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${visuals.badgeClass}`}
                              >
                                {item.statusLabel}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 group-hover:underline dark:text-blue-400">
                              <span>{item.actionLabel || "Open"}</span>
                              <ArrowRight size={11} />
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="shrink-0 self-end pb-0.5">
                        {!item.read ? (
                          <button
                            type="button"
                            onClick={(e) => handleMarkOneRead(e, item)}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400 transition cursor-pointer"
                            title="Mark as seen"
                            aria-label="Mark notification as seen"
                          >
                            <Check size={13} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleRemoveOne(e, item)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 transition cursor-pointer"
                            title="Remove seen notification"
                            aria-label="Remove seen notification"
                          >
                            <Trash2 size={11} />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
