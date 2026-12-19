import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Check, UserPlus, X } from "lucide-react";
import { getNotifications, markAllRead, markRead } from "../../services/notificationService";
import { formatDate, formatTime } from "../../utils/adminHelpers";

const POLL_MS = 30000;

const TYPES = {
  employee_registration: {
    icon: UserPlus,
    tone: "bg-blue-100 text-blue-600",
    action: "Review",
    done: "Reviewed",
  },
  assignment_declined: {
    icon: X,
    tone: "bg-red-100 text-red-600",
    action: "Reassign",
    done: "Reassigned",
  },
  general: { icon: Bell, tone: "bg-slate-100 text-slate-600", action: "", done: "" },
};

const timeAgo = (value) => {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.floor(hours / 24)} d ago`;
};

const Details = ({ n }) => {
  const m = n.meta || {};

  if (n.type === "assignment_declined" && m.bookingId) {
    const chips = [
      m.serviceName,
      m.customerName,
      m.scheduledStart && `${formatDate(m.scheduledStart)} · ${formatTime(m.scheduledStart)}`,
    ].filter(Boolean);

    return (
      <>
        <span className="mt-0.5 block text-xs text-slate-600">
          <span className="font-semibold text-slate-800">{m.employeeName}</span> declined{" "}
          <span className="font-semibold text-slate-800">{m.bookingId}</span>
        </span>
        <span className="mt-1.5 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <span key={chip} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
              {chip}
            </span>
          ))}
        </span>
        {m.reason && (
          <span className="mt-2 block rounded-lg bg-slate-50 p-2 text-xs italic text-slate-600">
            “{m.reason}”
          </span>
        )}
      </>
    );
  }

  return n.message ? <span className="mt-0.5 block text-xs text-slate-600">{n.message}</span> : null;
};

const NotificationBell = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const boxRef = useRef(null);

  const load = useCallback(async () => {
        if (document.hidden) return;
        
    try {
      const res = await getNotifications();
      setItems(res.data.data);
      setUnread(res.data.unreadCount);
    } catch {
      /* keep what is already shown */
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) load();
  };

  const openItem = (n) => {
    setOpen(false);
    if (!n.read) {
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      markRead(n._id).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const readAll = async () => {
    try {
      await markAllRead();
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnread(0);
    } catch {
      /* the next refresh will correct the count */
    }
  };

  const shown = onlyUnread ? items.filter((n) => !n.read) : items;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white ring-2 ring-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[calc(100vw-2rem)] max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[26rem]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-bold text-slate-900">Notifications</h2>
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                {[
                  { label: "All", value: false },
                  { label: "Unread", value: true },
                ].map((tab) => (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setOnlyUnread(tab.value)}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      onlyUnread === tab.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={readAll}
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[28rem] overflow-y-auto">
            {shown.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-slate-500">
                {onlyUnread ? "No unread notifications." : "You are all caught up."}
              </p>
            ) : (
              <ul>
                {shown.map((n) => {
                  const kind = TYPES[n.type] || TYPES.general;
                  const Icon = kind.icon;

                  return (
                    <li
                      key={n._id}
                      className={`border-b border-slate-100 last:border-0 ${n.read ? "" : "bg-blue-50"}`}
                    >
                      <div className="flex gap-3 px-4 py-3">
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${kind.tone}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <button type="button" onClick={() => openItem(n)} className="block w-full text-left">
                            <span className="flex items-start justify-between gap-2">
                              <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                              {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />}
                            </span>
                            <Details n={n} />
                            <span className="mt-1.5 block text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
                          </button>

                          {n.resolved && kind.done && (
                            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
                              <Check className="h-3 w-3" />
                              {kind.done}
                            </span>
                          )}
                          {!n.resolved && kind.action && (
                            <button
                              type="button"
                              onClick={() => openItem(n)}
                              className="mt-2 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              {kind.action}
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;