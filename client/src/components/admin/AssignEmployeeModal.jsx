import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import Button from "../ui/Button";
import { assignEmployee, reassignEmployee } from "../../services/bookingAdminService";
import {
  bookingRequest,
  findEmployeeConflict,
  formatTime,
  missingSkills,
} from "../../utils/adminHelpers";

const AssignEmployeeModal = ({ booking, bookings, employees, mode, onClose, onDone }) => {
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);

  const service = bookingRequest(booking)?.service;
  const required = service?.requiredSkills || [];

  const rows = useMemo(
    () =>
      employees
        .map((e) => {
          let reason = "";
          if (!e.isActive) {
            reason = "Account is deactivated";
          } else if (mode === "reassign" && booking.employee?._id === e._id) {
            reason = "Already assigned to this booking";
          } else {
            const missing = missingSkills(service, e);
            if (missing.length) {
              reason = `Missing skills: ${missing.join(", ")}`;
            } else {
              const c = findEmployeeConflict(
                bookings,
                e._id,
                booking._id,
                booking.scheduledStart,
                booking.scheduledEnd
              );
              if (c) {
                reason = `Busy with ${c.bookingId} (${formatTime(c.scheduledStart)} to ${formatTime(c.scheduledEnd)})`;
              }
            }
          }
          return { employee: e, reason };
        })
        .sort((a, b) => Number(Boolean(a.reason)) - Number(Boolean(b.reason))),
    [employees, bookings, booking, service, mode]
  );

  const availableCount = rows.filter((r) => !r.reason).length;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      const call = mode === "reassign" ? reassignEmployee : assignEmployee;
      const res = await call(booking._id, selected);
      toast.success(mode === "reassign" ? "Employee reassigned" : "Employee assigned");
      if (res.data.warning) toast(res.data.warning, { icon: "⚠️", duration: 6000 });
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not assign employee");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {mode === "reassign" ? "Reassign employee" : "Assign employee"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {required.length
                ? `Required skills: ${required.join(", ")}`
                : "This service needs no special skills."}
            </p>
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

        <div className="flex-1 space-y-2 overflow-y-auto p-5">
          {rows.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No employees exist yet. Add one in the Users screen first.
            </p>
          )}

          {rows.map(({ employee: e, reason }) => {
            const isSelected = selected === e._id;
            return (
              <button
                key={e._id}
                type="button"
                disabled={Boolean(reason)}
                onClick={() => setSelected(e._id)}
                className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                  isSelected
                    ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
                    : reason
                    ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-70"
                    : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                  {`${e.firstName?.[0] || ""}${e.lastName?.[0] || ""}`.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {e.firstName} {e.lastName}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(e.skills || []).length === 0 ? (
                      <span className="text-xs text-slate-400">No skills listed</span>
                    ) : (
                      e.skills.map((s) => (
                        <span key={s} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                          {s}
                        </span>
                      ))
                    )}
                  </div>
                  <p className={`mt-1.5 text-xs font-medium ${reason ? "text-red-600" : "text-green-600"}`}>
                    {reason || "Available for this time slot"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 p-5">
          <p className="text-xs text-slate-500">{availableCount} available</p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={!selected || busy}
              onClick={handleConfirm}
              className="disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Saving..." : mode === "reassign" ? "Reassign" : "Assign"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignEmployeeModal;