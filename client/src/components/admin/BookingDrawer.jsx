import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, MapPin, Phone, UserRound, X } from "lucide-react";
import Button from "../ui/Button";
import BookingStatusBadge from "./BookingStatusBadge";
import AssignEmployeeModal from "./AssignEmployeeModal";
import { cancelBooking, scheduleBooking } from "../../services/bookingAdminService";
import {
  addDays,
  addHoursToTime,
  bookingRequest,
  combineDateTime,
  customerName,
  findEmployeeConflict,
  formatDate,
  formatTime,
  parseTimeText,
  toDateInput,
  toTimeInput,
} from "../../utils/adminHelpers";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const Section = ({ title, children }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
    <div className="mt-2">{children}</div>
  </div>
);

const buildScheduleForm = (booking) => {
  const request = bookingRequest(booking);
  const pending = booking.status === "Pending";
  const base = pending ? new Date(request?.preferredDate || Date.now()) : new Date(booking.scheduledStart);

  let date = toDateInput(base);
  if (date < toDateInput(new Date())) date = toDateInput(addDays(1));

  const start = pending ? parseTimeText(request?.preferredTime) : toTimeInput(booking.scheduledStart);
  const end = pending
    ? addHoursToTime(start, request?.service?.durationHrs)
    : toTimeInput(booking.scheduledEnd);

  return { date, start, end };
};

const BookingDrawer = ({ booking, bookings, employees, onClose, onChanged }) => {
  const request = bookingRequest(booking);
  const service = request?.service;
  const status = booking.status;
  const isPending = status === "Pending";

  const [scheduleOpen, setScheduleOpen] = useState(isPending);
  const [form, setForm] = useState(() => buildScheduleForm(booking));
  const [assignMode, setAssignMode] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !assignMode && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, assignMode]);

  const canSchedule = ["Pending", "Confirmed", "Assigned"].includes(status);
  const canReassign = ["Assigned", "In Progress"].includes(status);
  const canCancel = !["Completed", "Cancelled"].includes(status);

  const slotStart = form.date && form.start ? combineDateTime(form.date, form.start) : null;
  const slotEnd = form.date && form.end ? combineDateTime(form.date, form.end) : null;
  const liveConflict =
    scheduleOpen && booking.employee && slotStart && slotEnd && slotEnd > slotStart
      ? findEmployeeConflict(bookings, booking.employee._id, booking._id, slotStart, slotEnd)
      : null;

  const tasks = booking.tasks || [];
  const doneTasks = tasks.filter((t) => t.status === "Completed").length;

  const saveSchedule = async () => {
    if (!slotStart || !slotEnd || Number.isNaN(slotStart.getTime()) || Number.isNaN(slotEnd.getTime())) {
      toast.error("Choose a date and both times");
      return;
    }
    if (slotEnd <= slotStart) {
      toast.error("The end time must be after the start time");
      return;
    }
    if (slotStart < new Date()) {
      toast.error("The booking must start in the future");
      return;
    }
    if (liveConflict) {
      toast.error(`The assigned employee is already booked (${liveConflict.bookingId}) at that time`);
      return;
    }

    setBusy(true);
    try {
      await scheduleBooking(booking._id, {
        scheduledStart: slotStart.toISOString(),
        scheduledEnd: slotEnd.toISOString(),
      });
      toast.success(isPending ? "Booking scheduled" : "Booking rescheduled");
      setScheduleOpen(false);
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not schedule booking");
    } finally {
      setBusy(false);
    }
  };

  const confirmCancel = async () => {
    if (reason.trim().length < 5) {
      toast.error("Please enter a cancellation reason (at least 5 characters)");
      return;
    }
    setBusy(true);
    try {
      await cancelBooking(booking._id, reason.trim());
      toast.success("Booking cancelled");
      setCancelling(false);
      setReason("");
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not cancel booking");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Booking</p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">{booking.bookingId}</h2>
            <div className="mt-2">
              <BookingStatusBadge status={status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {status === "Cancelled" && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              This booking was cancelled. {booking.notes}
            </div>
          )}

          <Section title="Customer and service">
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-slate-900">{customerName(request)}</p>
              {request?.customer?.phone && (
                <a href={`tel:${request.customer.phone}`} className="flex items-center gap-2 text-slate-600 hover:text-blue-600">
                  <Phone className="h-4 w-4 text-slate-400" />
                  {request.customer.phone}
                </a>
              )}
              <p className="text-slate-700">{service?.name || "Deleted service"}</p>
              {request?.address && (
                <p className="flex items-start gap-2 text-slate-600">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  {request.address}
                </p>
              )}
              {booking.quotation?.quoteId && (
                <p className="text-xs text-slate-400">From quotation {booking.quotation.quoteId}</p>
              )}
            </div>
          </Section>

          <Section title="Schedule">
            {!isPending && !scheduleOpen && (
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 text-sm text-slate-700">
                  <p className="flex items-center gap-2 font-medium">
                    <CalendarDays className="h-4 w-4 text-slate-400" />
                    {formatDate(booking.scheduledStart)}
                  </p>
                  <p className="pl-6 text-slate-500">
                    {formatTime(booking.scheduledStart)} to {formatTime(booking.scheduledEnd)}
                  </p>
                </div>
                {canSchedule && (
                  <Button
                    variant="outline"
                    className="px-3 py-1.5"
                    onClick={() => {
                      setForm(buildScheduleForm(booking));
                      setScheduleOpen(true);
                    }}
                  >
                    Reschedule
                  </Button>
                )}
              </div>
            )}

            {isPending && !scheduleOpen && (
              <Button onClick={() => setScheduleOpen(true)}>Schedule booking</Button>
            )}

            {scheduleOpen && (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                {request && (
                  <p className="text-xs text-slate-500">
                    The customer prefers {formatDate(request.preferredDate)} at {request.preferredTime}
                    {service?.durationHrs ? ` (about ${service.durationHrs} hrs)` : ""}.
                  </p>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700">Date</label>
                  <input
                    type="date"
                    min={toDateInput(new Date())}
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className={`${inputClass} mt-1`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Start time</label>
                    <input
                      type="time"
                      value={form.start}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          start: e.target.value,
                          end: addHoursToTime(e.target.value || "09:00", service?.durationHrs),
                        })
                      }
                      className={`${inputClass} mt-1`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">End time</label>
                    <input
                      type="time"
                      value={form.end}
                      onChange={(e) => setForm({ ...form, end: e.target.value })}
                      className={`${inputClass} mt-1`}
                    />
                  </div>
                </div>

                {liveConflict && (
                  <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                    Conflict: {booking.employee.firstName} {booking.employee.lastName} is already booked
                    ({liveConflict.bookingId}, {formatTime(liveConflict.scheduledStart)} to{" "}
                    {formatTime(liveConflict.scheduledEnd)}). Pick another time or reassign first.
                  </p>
                )}

                <div className="flex gap-3">
                  {!isPending && (
                    <Button variant="outline" className="flex-1" onClick={() => setScheduleOpen(false)}>
                      Cancel
                    </Button>
                  )}
                  <Button
                    className="flex-1 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={busy || Boolean(liveConflict)}
                    onClick={saveSchedule}
                  >
                    {busy ? "Saving..." : isPending ? "Confirm schedule" : "Save new time"}
                  </Button>
                </div>
              </div>
            )}
          </Section>

          <Section title="Assigned employee">
            {booking.employee ? (
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm">
                  <p className="font-semibold text-slate-900">
                    {booking.employee.firstName} {booking.employee.lastName}
                  </p>
                  {booking.employee.phone && (
                    <p className="mt-0.5 text-slate-500">{booking.employee.phone}</p>
                  )}
                </div>
                {canReassign && (
                  <Button variant="outline" className="px-3 py-1.5" onClick={() => setAssignMode("reassign")}>
                    Reassign
                  </Button>
                )}
              </div>
            ) : status === "Confirmed" ? (
              <Button className="gap-2" onClick={() => setAssignMode("assign")}>
                <UserRound className="h-4 w-4" />
                Assign employee
              </Button>
            ) : (
              <p className="text-sm text-slate-400">
                {isPending ? "Schedule the booking first." : "No employee assigned."}
              </p>
            )}
          </Section>

          {tasks.length > 0 && (
            <Section title="Checklist progress">
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-blue-600"
                  style={{ width: `${Math.round((doneTasks / tasks.length) * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {doneTasks} of {tasks.length} tasks completed
              </p>
            </Section>
          )}

          {request?.description && (
            <Section title="Customer notes">
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{request.description}</p>
            </Section>
          )}
        </div>

        {canCancel && (
          <div className="border-t border-slate-100 p-5">
            {cancelling ? (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Why is this booking being cancelled?
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  maxLength={300}
                  autoFocus
                  placeholder="e.g. Customer asked to cancel"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
                />
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setCancelling(false);
                      setReason("");
                    }}
                  >
                    Keep booking
                  </Button>
                  <Button
                    variant="danger"
                    className="flex-1 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={busy}
                    onClick={confirmCancel}
                  >
                    {busy ? "Cancelling..." : "Confirm cancellation"}
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="danger" className="w-full" onClick={() => setCancelling(true)}>
                Cancel booking
              </Button>
            )}
          </div>
        )}
      </div>

      {assignMode && (
        <div onClick={(e) => e.stopPropagation()}>
          <AssignEmployeeModal
            booking={booking}
            bookings={bookings}
            employees={employees}
            mode={assignMode}
            onClose={() => setAssignMode(null)}
            onDone={() => {
              setAssignMode(null);
              onChanged();
            }}
          />
        </div>
      )}
    </div>
  );
};

export default BookingDrawer;