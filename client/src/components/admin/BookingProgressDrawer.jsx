import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, Clock, X } from "lucide-react";
import BookingStatusBadge from "./BookingStatusBadge";
import {
  bookingRequest,
  customerName,
  formatDate,
  formatTime,
  imageSrc,
} from "../../utils/adminHelpers";
import { getBookingProgress, getProgressPhoto } from "../../services/bookingProgressService";

const STAGES = ["Before", "During", "After"];

const when = (value) => (value ? `${formatDate(value)} · ${formatTime(value)}` : "—");

const Pill = ({ ok, children }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
      ok ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
    }`}
  >
    {ok ? <Check className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
    {children}
  </span>
);

const Section = ({ title, children }) => (
  <section>
    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
    <div className="mt-2">{children}</div>
  </section>
);

const DOT = {
  warn: "bg-red-500",
  ok: "bg-green-500",
  done: "bg-green-500",
  start: "bg-orange-500",
  photo: "bg-violet-500",
  note: "bg-amber-500",
  task: "bg-cyan-500",
};

const PhotoThumb = ({ bookingId, photo, onOpen }) => {
  const [src, setSrc] = useState(photo.url ? imageSrc(photo.url) : null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (photo.url || !photo.stored) return undefined;
    let objectUrl = null;
    let cancelled = false;
    getProgressPhoto(bookingId, photo.id)
      .then((res) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(res.data);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [bookingId, photo.id, photo.url, photo.stored]);

  const box =
    "flex h-24 w-full items-center justify-center rounded-lg border border-dashed border-slate-300 p-1 text-center text-[11px] text-slate-400";

  if (failed) return <div className={box}>File not found on this server</div>;
  if (!photo.url && !photo.stored) return <div className={box}>No file link</div>;
  if (!src) return <div className="h-24 w-full animate-pulse rounded-lg bg-slate-100" />;

  return (
    <img
      src={src}
      alt={`${photo.stage} photo`}
      onClick={() => onOpen(src)}
      onError={() => setFailed(true)}
      className="h-24 w-full cursor-zoom-in rounded-lg border border-slate-200 object-cover"
    />
  );
};

const BookingProgressDrawer = ({ booking, onClose, onReassign }) => {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getBookingProgress(booking._id)
      .then((res) => {
        if (!cancelled) setData(res.data.data);
      })
      .catch((err) => {
        if (cancelled) return;
        setFailed(true);
        toast.error(err.response?.data?.message || "Could not load the progress");
      });
    return () => {
      cancelled = true;
    };
  }, [booking._id]);

  const req = bookingRequest(booking);
  const completed = booking.status === "Completed" || data?.booking.status === "Completed";
  const milestones = data
    ? [
        data.assignment?.response === "Accepted",
        !!data.booking.serviceStartedAt,
        data.gate.before && data.gate.during && data.gate.after && data.gate.note,
        completed,
      ]
    : [];
  const percent = completed
    ? 100
    : milestones.length
      ? Math.round((milestones.filter(Boolean).length / milestones.length) * 100)
      : 0;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Service progress</p>
            <h2 className="text-lg font-bold text-slate-900">{booking.bookingId}</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {customerName(req)} · {req?.service?.name || "Service"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <BookingStatusBadge status={booking.status} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {!data && !failed && <div className="h-40 animate-pulse rounded-xl bg-slate-100" />}
          {failed && <p className="text-sm text-slate-500">The progress could not be loaded. Try again later.</p>}

          {data && (
            <>
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-900">Overall progress</span>
                  <span className="text-slate-500">{percent}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-green-600 transition-all" style={{ width: `${percent}%` }} />
                </div>
              </div>

              <Section title="Employee">
                {data.employee ? (
                  <div className="text-sm text-slate-900">
                    <p className="font-semibold">{data.employee.name}</p>
                    <p className="text-xs text-slate-500">{data.employee.phone || data.employee.email}</p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No employee is assigned yet.</p>
                )}
                {data.assignment?.response === "Declined" && (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <p className="font-semibold">The employee declined this job.</p>
                    {data.assignment.declineReason && <p className="mt-1">{data.assignment.declineReason}</p>}
                                        {onReassign && (
                      <button
                        type="button"
                        onClick={onReassign}
                        className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Reassign to another employee
                      </button>
                    )}
                  </div>
                )}
                {data.employee && !data.assignment && (
                  <p className="mt-2 text-xs text-slate-500">Waiting for the employee to accept or decline.</p>
                )}
              </Section>

              <Section title="Where it stands">
                <div className="flex flex-wrap gap-2">
                  <Pill ok={data.assignment?.response === "Accepted"}>Accepted</Pill>
                  <Pill ok={!!data.booking.serviceStartedAt}>Started</Pill>
                  <Pill ok={booking.status === "Completed"}>Completed</Pill>
                  
                </div>
                <p className="mt-3 text-xs text-slate-500">Needed before the job can be completed:</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  <Pill ok={data.gate.before}>Before photo</Pill>
                  <Pill ok={data.gate.during}>During photo</Pill>
                  <Pill ok={data.gate.after}>After photo</Pill>
                  <Pill ok={data.gate.note}>Work note</Pill>
                </div>

              </Section>

                            <Section title="Customer confirmation">
                {data.booking.issueFlagged ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <p className="font-semibold">The customer reported an issue</p>
                    {data.booking.signoffNote && <p className="mt-1">{data.booking.signoffNote}</p>}
                    <p className="mt-1 text-xs">{when(data.booking.customerSignedOffAt)}</p>
                  </div>
                ) : data.booking.customerSignedOff ? (
                  <p className="text-sm text-green-700">
                    The customer confirmed the work on {when(data.booking.customerSignedOffAt)}.
                  </p>
                ) : (
                  <p className="text-sm text-slate-500">
                    {completed
                      ? "Waiting for the customer to confirm. This does not delay the invoice."
                      : "The customer can confirm once the work is completed."}
                  </p>
                )}
              </Section>

              <Section title={`Checklist (${data.checklist.done} of ${data.checklist.total})`}>
                {data.checklist.total === 0 ? (
                  <p className="text-sm text-slate-500">No checklist tasks for this service.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {data.checklist.items.map((c, i) => (
                      <li key={`${c.title}-${i}`} className="flex items-start gap-2 text-sm">
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            c.status === "Completed"
                              ? "border-green-600 bg-green-600 text-white"
                              : "border-slate-300"
                          }`}
                        >
                          {c.status === "Completed" && <Check className="h-3 w-3" />}
                        </span>
                        <span className={c.status === "Completed" ? "text-slate-500 line-through" : "text-slate-900"}>
                          {c.title}
                          {c.essential && <span className="ml-1 text-xs text-slate-400">(essential)</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

                            <Section title="Photos">
                <div className="space-y-4">
                  {STAGES.map((stage) => {
                    const list = data.photos.filter((p) => p.stage === stage);
                    return (
                      <div key={stage}>
                        <p className="text-sm font-semibold text-slate-900">
                          {stage} <span className="font-normal text-slate-400">({list.length})</span>
                        </p>
                        {list.length === 0 ? (
                          <p className="text-xs text-slate-400">Not uploaded yet.</p>
                        ) : (
                          <div className="mt-1 grid grid-cols-3 gap-2">
                            {list.map((p) => (
                              <PhotoThumb
                                key={p.id || p.url}
                                bookingId={booking._id}
                                photo={p}
                                onOpen={setZoom}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Section>

              <Section title="Work notes">
                {data.notes.length === 0 ? (
                  <p className="text-sm text-slate-500">No notes yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.notes.map((n, i) => (
                      <li key={i} className="rounded-lg bg-slate-50 p-3 text-sm text-slate-900">
                        <p>{n.text || "(empty note)"}</p>
                        <p className="mt-1 text-xs text-slate-400">{when(n.at)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section title="Attendance">
                {data.attendance.length === 0 ? (
                  <p className="text-sm text-slate-500">No clock-in around this service yet.</p>
                ) : (
                  <ul className="space-y-1 text-sm text-slate-900">
                    {data.attendance.map((s, i) => (
                      <li key={i}>
                        {when(s.clockIn)} to {s.clockOut ? when(s.clockOut) : "still clocked in"}
                        {s.clockOut && <span className="text-xs text-slate-400"> ({s.workedMinutes} min)</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section title="Timeline">
                <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                  {data.timeline.map((e, i) => (
                    <li key={i} className="relative">
                      <span className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ${DOT[e.kind] || "bg-blue-500"}`} />
                      <p className="text-sm font-medium text-slate-900">{e.label}</p>
                      {e.detail && <p className="text-xs text-slate-500">{e.detail}</p>}
                      <p className="text-xs text-slate-400">{when(e.at)}</p>
                    </li>
                  ))}
                </ol>
              </Section>
            </>
          )}
        </div>
      </aside>

      {zoom && (
        <div
          className="fixed inset-0 z-[70] flex cursor-zoom-out items-center justify-center bg-black/80 p-4"
          onClick={() => setZoom(null)}
        >
          <img src={zoom} alt="Enlarged" className="max-h-[90vh] max-w-[90vw] rounded-lg" />
        </div>
      )}
    </>
  );
};

export default BookingProgressDrawer;