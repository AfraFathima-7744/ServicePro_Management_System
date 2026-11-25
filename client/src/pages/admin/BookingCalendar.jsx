import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "../../components/ui/Button";
import StatCard from "../../components/admin/StatCard";
import BookingStatusBadge from "../../components/admin/BookingStatusBadge";
import BookingDrawer from "../../components/admin/BookingDrawer";
import BookingProgressDrawer from "../../components/admin/BookingProgressDrawer";
import { getBookings } from "../../services/bookingAdminService";
import { getUsers } from "../../services/userService";
import { getDeclinedJobs } from "../../services/bookingProgressService";
import {
  BOOKING_STATUS,
  bookingRequest,
  customerName,
  dayKey,
  formatDate,
  formatTime,
} from "../../utils/adminHelpers";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_CHIPS = 3;
const PROGRESS_ORDER = { "In Progress": 0, Assigned: 1, Completed: 2 };

const monthStart = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const timeOrDash = (d) => (d ? formatTime(d) : "—");

const BookingCalendar = () => {
  const [bookings, setBookings] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => dayKey(new Date()));
  const [selectedId, setSelectedId] = useState(null);
  const [progressId, setProgressId] = useState(null);
  const [showAllProgress, setShowAllProgress] = useState(false);
  const [declined, setDeclined] = useState([]);
  const [reassignId, setReassignId] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const load = useCallback(async () => {
    try {
  const [bRes, uRes, dRes] = await Promise.all([
        getBookings(),
        getUsers({ role: "employee" }),
        getDeclinedJobs().catch(() => null),
      ]);
      setBookings(bRes.data.data);
      setEmployees(uRes.data.data);
      setDeclined(dRes?.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

    // Opened from a notification: /admin/bookings?booking=<id>&reassign=1
  useEffect(() => {
    const target = searchParams.get("booking");
    if (!target || loading) return;

    if (bookings.some((b) => b._id === target)) {
      setSelectedId(target);
      setReassignId(searchParams.get("reassign") === "1" ? target : null);
    } else {
      toast.error("That booking could not be found");
    }
    setSearchParams({}, { replace: true });
  }, [searchParams, loading, bookings, setSearchParams]);

  const openForReassign = (id) => {
    setProgressId(null);
    setSelectedId(id);
    setReassignId(id);
  };

  const counts = useMemo(() => {
    const map = {};
    Object.keys(BOOKING_STATUS).forEach((s) => {
      map[s] = bookings.filter((b) => b.status === s).length;
    });
    return map;
  }, [bookings]);

  const queue = useMemo(
    () =>
      bookings
        .filter((b) => b.status === "Pending")
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    [bookings]
  );

  const awaiting = useMemo(
    () =>
      bookings
        .filter((b) => b.status === "Confirmed" && !b.employee)
        .sort((a, b) => new Date(a.scheduledStart) - new Date(b.scheduledStart)),
    [bookings]
  );

  const progressList = useMemo(
    () =>
      bookings
        .filter((b) => b.employee && PROGRESS_ORDER[b.status] !== undefined)
        .sort(
          (a, b) =>
            PROGRESS_ORDER[a.status] - PROGRESS_ORDER[b.status] ||
            new Date(b.scheduledStart || b.createdAt) - new Date(a.scheduledStart || a.createdAt)
        ),
    [bookings]
  );

  const byDay = useMemo(() => {
    const map = {};
    bookings
      .filter((b) => b.scheduledStart && b.status !== "Pending" && b.status !== "Cancelled")
      .sort((a, b) => new Date(a.scheduledStart) - new Date(b.scheduledStart))
      .forEach((b) => {
        const key = dayKey(b.scheduledStart);
        (map[key] = map[key] || []).push(b);
      });
    return map;
  }, [bookings]);

  const cells = useMemo(() => {
    const first = monthStart(month);
    const offset = (first.getDay() + 6) % 7;
    return Array.from(
      { length: 42 },
      (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + i)
    );
  }, [month]);

  const todayKey = dayKey(new Date());
  const dayBookings = byDay[selectedDay] || [];
  const selected = bookings.find((b) => b._id === selectedId) || null;
  const progressBooking = bookings.find((b) => b._id === progressId) || null;

  const goToday = () => {
    setMonth(monthStart(new Date()));
    setSelectedDay(todayKey);
  };

  const shiftMonth = (delta) =>
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  const bookingLabel = (b) => {
    const req = bookingRequest(b);
    return `${customerName(req)} · ${req?.service?.name || "Service"}`;
  };

  const requestedSlot = (b) => {
    const req = bookingRequest(b);
    if (!req?.preferredDate) return "";
    return `Requested ${formatDate(req.preferredDate)}${req.preferredTime ? ` · ${req.preferredTime}` : ""}`;
  };

  const employeeName = (b) => (b.employee ? `${b.employee.firstName} ${b.employee.lastName}` : "Unassigned");

  const visibleProgress = showAllProgress ? progressList : progressList.slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Bookings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Schedule accepted quotations, assign employees, follow each service and keep the calendar conflict-free.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Needs scheduling" value={counts.Pending} />
        <StatCard label="Awaiting assignment" value={counts.Confirmed} />
        <StatCard label="Assigned" value={counts.Assigned} />
        <StatCard label="In progress" value={counts["In Progress"]} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <h2 className="text-base font-bold text-slate-900">
                {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
              </h2>
              <div className="flex items-center gap-2">
                <Button variant="outline" className="px-3 py-1.5" onClick={goToday}>
                  Today
                </Button>
                <Button variant="outline" className="px-2 py-1.5" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="px-2 py-1.5" onClick={() => shiftMonth(1)} aria-label="Next month">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50">
                  {WEEKDAYS.map((d) => (
                    <div key={d} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7">
                  {cells.map((date) => {
                    const key = dayKey(date);
                    const inMonth = date.getMonth() === month.getMonth();
                    const items = byDay[key] || [];
                    const isToday = key === todayKey;
                    const isSelected = key === selectedDay;

                    return (
                      <div
                        key={key}
                        onClick={() => {
                          setSelectedDay(key);
                          if (!inMonth) setMonth(monthStart(date));
                        }}
                        className={`min-h-[104px] cursor-pointer border-b border-r border-slate-100 p-1.5 transition-colors hover:bg-slate-50 ${
                          inMonth ? "bg-white" : "bg-slate-50/60"
                        } ${isSelected ? "ring-2 ring-inset ring-blue-500" : ""}`}
                      >
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                            isToday ? "bg-blue-600 text-white" : inMonth ? "text-slate-700" : "text-slate-400"
                          }`}
                        >
                          {date.getDate()}
                        </span>

                        <div className="mt-1 space-y-1">
                          {items.slice(0, MAX_CHIPS).map((b) => (
                            <button
                              key={b._id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(b._id);
                              }}
                              className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium ${BOOKING_STATUS[b.status]?.cls}`}
                            >
                              {formatTime(b.scheduledStart)} {customerName(bookingRequest(b))}
                            </button>
                          ))}
                          {items.length > MAX_CHIPS && (
                            <p className="px-1 text-[11px] font-medium text-slate-500">
                              +{items.length - MAX_CHIPS} more
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
            {["Confirmed", "Assigned", "In Progress", "Completed"].map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-sm ${BOOKING_STATUS[s].cls.split(" ")[0]}`} />
                {BOOKING_STATUS[s].label}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-6">
                    {declined.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-red-200 bg-white">
              <div className="flex items-center justify-between border-b border-red-100 bg-red-50 p-4">
                <h2 className="text-base font-bold text-red-700">Declined by an employee</h2>
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                  {declined.length}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {declined.map((d) => (
                  <div key={d.responseId} className="p-4">
                    <p className="text-sm font-semibold text-slate-900">
                      {d.bookingId} · {d.serviceName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {d.employeeName} declined{d.customerName ? ` · customer ${d.customerName}` : ""}
                    </p>
                    {d.scheduledStart && (
                      <p className="text-xs text-slate-400">
                        {formatDate(d.scheduledStart)} · {formatTime(d.scheduledStart)}
                      </p>
                    )}
                    {d.reason && (
                      <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs italic text-slate-600">“{d.reason}”</p>
                    )}
                    <Button className="mt-3 w-full" onClick={() => openForReassign(d.bookingObjectId)}>
                      Reassign
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <h2 className="text-base font-bold text-slate-900">Needs scheduling</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {queue.length}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {loading && <div className="m-4 h-12 animate-pulse rounded bg-slate-100" />}
              {!loading && queue.length === 0 && (
                <p className="p-4 text-sm text-slate-500">
                  Nothing waiting. Accepted quotations appear here to be scheduled.
                </p>
              )}
              {queue.map((b) => (
                <div key={b._id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{b.bookingId}</p>
                    <p className="truncate text-xs text-slate-500">{bookingLabel(b)}</p>
                    {requestedSlot(b) && <p className="text-xs text-slate-400">{requestedSlot(b)}</p>}
                  </div>
                  <Button className="shrink-0 px-3 py-1.5" onClick={() => setSelectedId(b._id)}>
                    Schedule
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <h2 className="text-base font-bold text-slate-900">Awaiting an employee</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {awaiting.length}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {!loading && awaiting.length === 0 && (
                <p className="p-4 text-sm text-slate-500">Every scheduled booking has an employee.</p>
              )}
              {awaiting.map((b) => (
                <div key={b._id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{b.bookingId}</p>
                    <p className="truncate text-xs text-slate-500">{bookingLabel(b)}</p>
                    <p className="text-xs text-slate-400">
                      {formatDate(b.scheduledStart)} · {timeOrDash(b.scheduledStart)}
                    </p>
                  </div>
                  <Button className="shrink-0 px-3 py-1.5" onClick={() => setSelectedId(b._id)}>
                    Assign
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <h2 className="text-base font-bold text-slate-900">Service progress</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {progressList.length}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {!loading && progressList.length === 0 && (
                <p className="p-4 text-sm text-slate-500">
                  Assigned services appear here. Open one to follow the employee's work.
                </p>
              )}
              {visibleProgress.map((b) => (
                <button
                  key={b._id}
                  type="button"
                  onClick={() => setProgressId(b._id)}
                  className="block w-full p-4 text-left hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{b.bookingId}</p>
                    <BookingStatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">{bookingLabel(b)}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{employeeName(b)} · View progress</p>
                </button>
              ))}
              {progressList.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllProgress((v) => !v)}
                  className="block w-full p-3 text-center text-xs font-semibold text-blue-600 hover:bg-slate-50"
                >
                  {showAllProgress ? "Show fewer" : `Show all ${progressList.length}`}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-4">
              <h2 className="text-base font-bold text-slate-900">
                {selectedDay === todayKey ? "Today" : formatDate(`${selectedDay}T00:00:00`)}
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {dayBookings.length === 0 && (
                <p className="p-4 text-sm text-slate-500">No bookings on this day.</p>
              )}
              {dayBookings.map((b) => (
                <button
                  key={b._id}
                  type="button"
                  onClick={() => setSelectedId(b._id)}
                  className="block w-full p-4 text-left hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {timeOrDash(b.scheduledStart)} to {timeOrDash(b.scheduledEnd)}
                    </p>
                    <BookingStatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">{bookingLabel(b)}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{employeeName(b)}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {selected && (
        <BookingDrawer
          key={selected._id}
          booking={selected}
          bookings={bookings}
          employees={employees}
          startReassign={reassignId === selected._id}
          onClose={() => {
            setSelectedId(null);
            setReassignId(null);
          }}
          onChanged={load}
        />
      )}

      {progressBooking && (
        <BookingProgressDrawer
          key={progressBooking._id}
          booking={progressBooking}
          onClose={() => setProgressId(null)}
          onReassign={() => openForReassign(progressBooking._id)}
        />
      )}
    </div>
  );
};

export default BookingCalendar;