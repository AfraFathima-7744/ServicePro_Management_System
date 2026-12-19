import { useState } from "react";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import Button from "../ui/Button";
import { updateEmployeeSkills } from "../../services/userService";
import { parseSkills } from "../../utils/adminHelpers";

const SkillsModal = ({ user, onClose, onSaved }) => {
  const [value, setValue] = useState((user.skills || []).join(", "));
  const [saving, setSaving] = useState(false);
  const preview = parseSkills(value);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateEmployeeSkills(user._id, preview);
      toast.success("Skills updated");
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update skills");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Edit skills</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {user.firstName} {user.lastName}
        </p>

        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Plumbing, Electrical (comma separated)"
          className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          autoFocus
        />

        <div className="mt-3 flex min-h-[28px] flex-wrap gap-1.5">
          {preview.length === 0 ? (
            <span className="text-xs text-slate-400">No skills added</span>
          ) : (
            preview.map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
              >
                {skill}
              </span>
            ))
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save skills"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SkillsModal;