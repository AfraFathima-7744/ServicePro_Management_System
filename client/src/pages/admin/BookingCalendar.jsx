import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "../../components/ui/Button";
import StatCard from "../../components/admin/StatCard";
import BookingStatusBadge from "../../components/admin/BookingStatusBadge";
import BookingDrawer from "../../components/admin/BookingDrawer";
import { getBookings } from "../../services/bookingAdminService";
import { getUsers } from "../../services/userService";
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

const monthStart = (date) => new Date(date.getFullYear(), date.getMonth(), 1);

const BookingCalendar = () => {
  const [bookings, setBookings] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => dayKey(new Date()));
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [bRes, uRes] = await Promise.all([getBookings(), getUsers({ role: "employee" })]);
      setBookings(bRes.data.data);
      setEmployees(uRes.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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

  const byDay = useMemo(() => {
    const map = {};
    bookings
      .filter((b) => b.status !== "Pending" && b.status !== "Cancelled")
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

  const goToday = () => {
    setMonth(monthStart(new Date()));
    setSelectedDay(todayKey);
  };

  const shiftMonth = (delta) =>
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  const bookingLabel = (b) => {
    const req = bookingRequest(b);
    return `${customerName(req)} · ${req?.service?.name || "Deleted service"}`;
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Bookings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Schedule accepted quotations, assign employees and keep the calendar conflict-free.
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
                            isToday
                              ? "bg-blue-600 text-white"
                              : inMonth
                              ? "text-slate-700"
                              : "text-slate-400"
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
                  </div>
                  <Button className="shrink-0 px-3 py-1.5" onClick={() => setSelectedId(b._id)}>
                    Schedule
                  </Button>
                </div>
              ))}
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
                      {formatTime(b.scheduledStart)} to {formatTime(b.scheduledEnd)}
                    </p>
                    <BookingStatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">{bookingLabel(b)}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {b.employee ? `${b.employee.firstName} ${b.employee.lastName}` : "Unassigned"}
                  </p>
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
          onClose={() => setSelectedId(null)}
          onChanged={load}
        />
      )}
    </div>
  );
};

export default BookingCalendar;