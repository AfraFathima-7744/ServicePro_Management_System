import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import Button from "../../components/ui/Button";
import {
  approveRegistration,
  getRegistrationImage,
  getRegistrations,
  rejectRegistration,
} from "../../services/registrationService";
import { formatDate } from "../../utils/adminHelpers";
import SkillPicker from "../../components/admin/SkillPicker";
import { useSkillOptions } from "../../utils/useSkillOptions";

const TABS = [
  { key: "Pending Approval", label: "Pending", count: "pending" },
  { key: "Approved", label: "Approved", count: "approved" },
  { key: "Rejected", label: "Rejected", count: "rejected" },
];

const BADGE = {
  "Pending Approval": "bg-amber-100 text-amber-700",
  Approved: "bg-green-100 text-green-700",
  Rejected: "bg-red-100 text-red-700",
};

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const fullName = (p) => `${p.firstName} ${p.lastName}`;

const StatusPill = ({ status }) => (
  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[status] || ""}`}>
    {status === "Pending Approval" ? "Pending" : status}
  </span>
);

// Images need the admin token, so they are fetched as files and shown from memory
const SecureImage = ({ id, kind, alt, className, onOpen }) => {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url = null;
    let cancelled = false;
    getRegistrationImage(id, kind)
      .then((res) => {
        if (cancelled) return;
        url = URL.createObjectURL(res.data);
        setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, kind]);

  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-xs text-slate-400 ${className}`}>
        No image
      </div>
    );
  }
  if (!src) return <div className={`animate-pulse bg-slate-100 ${className}`} />;

  return (
    <img
      src={src}
      alt={alt}
      onClick={() => onOpen?.(src)}
      className={`cursor-zoom-in object-cover ${className}`}
    />
  );
};

const Field = ({ label, children }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
    <p className="mt-0.5 text-sm text-slate-900">{children || "—"}</p>
  </div>
);

const Registrations = () => {
  const [tab, setTab] = useState("Pending Approval");
  const [data, setData] = useState({ items: [], counts: { pending: 0, approved: 0, rejected: 0 } });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [zoom, setZoom] = useState(null);
  const [mode, setMode] = useState(null); // "approve" | "reject"
  const [skills, setSkills] = useState([]);
  const skillOptions = useSkillOptions();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (status) => {
    setLoading(true);
    try {
      const res = await getRegistrations(status);
      setData({ items: res.data.data, counts: res.data.counts });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load registrations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(tab);
  }, [tab, load]);

  const closeAll = () => {
    setMode(null);
    setSelected(null);
    setReason("");
  };

  const openApprove = () => {
        setSkills([...new Set([...(selected.user?.skills || []), selected.skillCategory?.name].filter(Boolean))]);
    setMode("approve");
  };

  const doApprove = async () => {
    setBusy(true);
    try {
      await approveRegistration(selected._id, skills);
      toast.success(`${selected.firstName} can now sign in`);
      closeAll();
      load(tab);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not approve this registration");
    } finally {
      setBusy(false);
    }
  };

  const doReject = async () => {
    if (reason.trim().length < 5) {
      toast.error("Please give a reason of at least 5 characters");
      return;
    }
    setBusy(true);
    try {
      await rejectRegistration(selected._id, reason.trim());
      toast.success("Registration rejected");
      closeAll();
      load(tab);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reject this registration");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-slate-900">Employee registrations</h1>
      <p className="mt-1 text-sm text-slate-500">
        Review each application. An employee can sign in only after you approve it.
      </p>

      <div className="mt-6 flex gap-6 overflow-x-auto border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition-colors ${
              tab === t.key
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label} ({data.counts[t.count]})
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Applicant</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Skill</th>
              <th className="px-4 py-3">Applied</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  Loading...
                </td>
              </tr>
            )}
            {!loading && data.items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  Nothing here yet.
                </td>
              </tr>
            )}
            {!loading &&
              data.items.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{fullName(p)}</p>
                    <p className="text-xs text-slate-400">{p.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{p.phone}</td>
                  <td className="px-4 py-3 text-slate-700">{p.skillCategory?.name || "—"}</td>
                  <td className="px-4 py-3 text-slate-700">{formatDate(p.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={p.registrationStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="outline" className="px-3 py-1.5" onClick={() => setSelected(p)}>
                      View
                    </Button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <>
          <div className="fixed inset-0 z-40 bg-black/30" onClick={closeAll} />
          <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-5">
              <div className="flex items-center gap-4">
                <SecureImage
                  key={`${selected._id}-photo`}
                  id={selected._id}
                  kind="photo"
                  alt="Profile"
                  className="h-16 w-16 rounded-full"
                  onOpen={setZoom}
                />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{fullName(selected)}</h2>
                  <StatusPill status={selected.registrationStatus} />
                </div>
              </div>
              <button
                type="button"
                onClick={closeAll}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-4">
                <Field label="Email">{selected.email}</Field>
                <Field label="Phone">{selected.phone}</Field>
                <Field label="NIC number">{selected.nicNumber}</Field>
                <Field label="Skill">{selected.skillCategory?.name}</Field>
                <div className="col-span-2">
                  <Field label="Address">{selected.address}</Field>
                </div>
                <Field label="Applied">{formatDate(selected.createdAt)}</Field>
                {selected.employeeId && <Field label="Employee ID">{selected.employeeId}</Field>}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  NIC photos (click to enlarge)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <SecureImage
                      key={`${selected._id}-nic-front`}
                      id={selected._id}
                      kind="nic-front"
                      alt="NIC front"
                      className="h-32 w-full rounded-lg border border-slate-200"
                      onOpen={setZoom}
                    />
                    <p className="mt-1 text-center text-xs text-slate-500">Front</p>
                  </div>
                  <div>
                    <SecureImage
                      key={`${selected._id}-nic-back`}
                      id={selected._id}
                      kind="nic-back"
                      alt="NIC back"
                      className="h-32 w-full rounded-lg border border-slate-200"
                      onOpen={setZoom}
                    />
                    <p className="mt-1 text-center text-xs text-slate-500">Back</p>
                  </div>
                </div>
              </div>

              {selected.registrationStatus === "Rejected" && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <p className="font-semibold">Rejected {selected.reviewedAt && `on ${formatDate(selected.reviewedAt)}`}</p>
                  <p className="mt-1">{selected.rejectionReason}</p>
                </div>
              )}
            </div>

            {selected.registrationStatus !== "Approved" && (
              <div className="flex gap-3 border-t border-slate-100 p-5">
                {selected.registrationStatus === "Pending Approval" && (
                  <Button variant="outline" className="flex-1" onClick={() => setMode("reject")}>
                    Reject
                  </Button>
                )}
                <Button className="flex-1" onClick={openApprove}>
                  {selected.registrationStatus === "Rejected" ? "Approve anyway" : "Approve"}
                </Button>
              </div>
            )}
          </aside>
        </>
      )}

      {selected && mode === "approve" && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Approve {fullName(selected)}?</h3>
            <p className="mt-1 text-sm text-slate-500">
              The account is activated and they can sign in right away. Check the skills below.
              Only matching skills can be assigned to a service.
            </p>
             <label className="mt-4 block text-sm font-medium text-slate-700">Skills</label>
            <div className="mt-1">
              <SkillPicker value={skills} onChange={setSkills} options={skillOptions} />
            </div>
            
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setMode(null)}>
                Cancel
              </Button>
              <Button onClick={doApprove} disabled={busy} className="disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? "Approving..." : "Approve"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {selected && mode === "reject" && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Reject {fullName(selected)}?</h3>
            <p className="mt-1 text-sm text-slate-500">Tell them why. This reason is saved on the application.</p>
            <textarea
              rows={4}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="For example: the NIC photo is not readable."
              className={inputClass}
            />
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setMode(null)}>
                Cancel
              </Button>
              <Button onClick={doReject} disabled={busy} className="disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? "Rejecting..." : "Reject"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {zoom && (
        <div
          className="fixed inset-0 z-[70] flex cursor-zoom-out items-center justify-center bg-black/80 p-4"
          onClick={() => setZoom(null)}
        >
          <img src={zoom} alt="Enlarged" className="max-h-[90vh] max-w-[90vw] rounded-lg" />
        </div>
      )}
    </div>
  );
};

export default Registrations;