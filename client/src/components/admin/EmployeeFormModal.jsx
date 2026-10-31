import { useState } from "react";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import Button from "../ui/Button";
import { createEmployee } from "../../services/userService";
import { isValidEmail, isValidPhone, parseSkills } from "../../utils/adminHelpers";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";
const labelClass = "block text-sm font-medium text-slate-700";

const EmployeeFormModal = ({ onClose, onSaved }) => {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    skills: "",
  });
  const [saving, setSaving] = useState(false);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const validate = () => {
    if (!form.firstName.trim()) return "First name is required";
    if (!form.lastName.trim()) return "Last name is required";
    if (!isValidEmail(form.email)) return "Enter a valid email address";
    if (form.phone.trim() && !isValidPhone(form.phone)) return "Enter a valid phone number";
    if (form.password.length < 6) return "Password must be at least 6 characters";
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    setSaving(true);
    try {
      await createEmployee({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        skills: parseSkills(form.skills),
      });
      toast.success("Employee account created");
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create employee");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Add new employee</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>First name</label>
              <input
                value={form.firstName}
                onChange={(e) => setField("firstName", e.target.value)}
                placeholder="Ravi"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Last name</label>
              <input
                value={form.lastName}
                onChange={(e) => setField("lastName", e.target.value)}
                placeholder="Kumar"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                placeholder="ravi@example.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone (optional)</label>
              <input
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder="0771234567"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Temporary password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setField("password", e.target.value)}
              placeholder="Minimum 6 characters"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-slate-500">
              Share this with the employee securely. They use it to sign in.
            </p>
          </div>

          <div>
            <label className={labelClass}>Skills</label>
            <input
              value={form.skills}
              onChange={(e) => setField("skills", e.target.value)}
              placeholder="Plumbing, Electrical (comma separated)"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-slate-500">
              Use the same names as the skills on your services.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Creating..." : "Create employee"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EmployeeFormModal;