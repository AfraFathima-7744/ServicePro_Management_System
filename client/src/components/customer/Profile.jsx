import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  User,
  Mail,
  Phone,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Save,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { validatePassword, validatePhone } from "../../utils/validation";
import {
  getCurrentUser,
  updateProfile,
  changePassword,
  deleteAccount,
} from "../../services/authService";

const Profile = () => {
  const navigate = useNavigate();
  const { login, logout } = useAuth();

  // Active Tab: "personal" | "security" | "danger"
  const [activeTab, setActiveTab] = useState("personal");

  // Profile Information Form
  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });
  const [phoneError, setPhoneError] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");
  const [email, setEmail] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Delete Account Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError("");
    try {
      const data = await getCurrentUser();
      const u = data.user;
      setEmail(u.email || "");
      setProfileForm({
        firstName: u.firstName || "",
        lastName: u.lastName || "",
        phone: u.phone || "",
      });
    } catch {
      setProfileError("Failed to load user profile.");
      toast.error("Failed to load user profile.");
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadProfile();
    });
    return () => {
      active = false;
    };
  }, [loadProfile]);

  useEffect(() => {
    if (!showDeleteModal) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !deletingAccount) {
        setShowDeleteModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showDeleteModal, deletingAccount]);

  // Handle Profile Update
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === "phone" && phoneError) {
      const check = validatePhone(value, { required: false });
      setPhoneError(check.valid ? "" : check.message);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    if (!profileForm.firstName.trim() || !profileForm.lastName.trim()) {
      toast.error("First name and last name are required.");
      return;
    }

    const phoneCheck = validatePhone(profileForm.phone, { required: false });
    if (!phoneCheck.valid) {
      setPhoneError(phoneCheck.message);
      toast.error(phoneCheck.message);
      return;
    }
    setPhoneError("");

    setSavingProfile(true);

    try {
      const data = await updateProfile({
        firstName: profileForm.firstName.trim(),
        lastName: profileForm.lastName.trim(),
        phone: phoneCheck.value,
      });
      login(data.user);
      toast.success("Profile details updated successfully.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  // Handle Password Change
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === "newPassword" && newPasswordError) {
      const check = validatePassword(value);
      setNewPasswordError(check.valid ? "" : check.message);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (!passwordForm.currentPassword) {
      toast.error("Please enter your current password.");
      return;
    }

    if (!passwordForm.newPassword) {
      toast.error("Please enter a new password.");
      return;
    }

    const passwordCheck = validatePassword(passwordForm.newPassword);
    if (!passwordCheck.valid) {
      setNewPasswordError(passwordCheck.message);
      toast.error(passwordCheck.message);
      return;
    }
    setNewPasswordError("");

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("New password and confirm password do not match.");
      return;
    }

    if (passwordForm.currentPassword === passwordForm.newPassword) {
      toast.error("New password cannot be identical to your current password.");
      return;
    }

    setSavingPassword(true);

    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      toast.success("Password updated successfully.");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  // Handle Account Deletion
  const handleDeleteAccountSubmit = async (e) => {
    e.preventDefault();

    if (!deleteConfirmPassword) {
      toast.error("Please enter your password to confirm account deletion.");
      return;
    }

    setDeletingAccount(true);

    try {
      await deleteAccount({
        password: deleteConfirmPassword,
      });

      toast.success("Your account has been deleted successfully.");
      setShowDeleteModal(false);
      logout();
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete account.");
      setDeletingAccount(false);
    }
  };

  if (profileLoading) {
    return (
      <div className="flex h-64 items-center justify-center font-sans">
        <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <span>Loading account settings...</span>
        </div>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <span>{profileError}</span>
          <button
            type="button"
            onClick={loadProfile}
            className="self-start sm:self-auto rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 font-sans">
      {/* Title & Overview Banner */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Account Settings
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Manage your personal identity, security credentials, and account lifecycle.
        </p>
      </div>

      {/* User Header Profile Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 sm:p-8 text-white shadow-xl dark:border dark:border-slate-800">
        <div className="pointer-events-none absolute inset-0 -z-0">
          <div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-blue-500/20 blur-2xl" />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 text-2xl font-black text-white shadow-md ring-4 ring-white/10">
              {profileForm.firstName ? profileForm.firstName[0].toUpperCase() : "C"}
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                {profileForm.firstName} {profileForm.lastName}
              </h2>
              <p className="mt-1 text-xs text-slate-300 font-mono">
                {email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300 border-t sm:border-t-0 pt-3 sm:pt-0 border-white/10 w-full sm:w-auto">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Active Service Customer</span>
          </div>
        </div>
      </div>

      {/* Navigation Tab Pills */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("personal")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
            activeTab === "personal"
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:border-slate-800"
          }`}
        >
          <User size={16} />
          <span>Personal Information</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
            activeTab === "security"
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:border-slate-800"
          }`}
        >
          <KeyRound size={16} />
          <span>Security & Password</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("danger")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
            activeTab === "danger"
              ? "bg-red-600 text-white shadow-md shadow-red-600/20"
              : "bg-white text-red-600 hover:bg-red-50 border border-red-200 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30 dark:border-red-900/50"
          }`}
        >
          <Trash2 size={16} />
          <span>Danger Zone</span>
        </button>
      </div>

      {/* TAB 1: Personal Information */}
      {activeTab === "personal" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Personal Information
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Update your primary contact details used for service visits and quotes.
            </p>
          </div>

          <form onSubmit={handleProfileSubmit} className="mt-6 space-y-5">
            {/* Read-Only Email Field */}
            <div>
              <label className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Mail size={14} className="text-slate-400" />
                  Email Address
                </span>
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  Account Identifier (Immutable)
                </span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:text-sm font-medium text-slate-500 outline-none cursor-not-allowed dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-400"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none">
                  <CheckCircle2 size={16} className="text-emerald-500" />
                </div>
              </div>
            </div>

            {/* Name Grid */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="firstName"
                  value={profileForm.firstName}
                  onChange={handleProfileChange}
                  required
                  placeholder="e.g. John"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs sm:text-sm text-slate-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="lastName"
                  value={profileForm.lastName}
                  onChange={handleProfileChange}
                  required
                  placeholder="e.g. Doe"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs sm:text-sm text-slate-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            {/* Phone Number */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Phone size={14} className="text-slate-400" />
                Contact Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={profileForm.phone}
                onChange={handleProfileChange}
                onBlur={() => {
                  const check = validatePhone(profileForm.phone, { required: false });
                  setPhoneError(check.valid ? "" : check.message);
                }}
                placeholder="e.g. 077 123 4567 or +94 77 123 4567"
                className={`w-full rounded-xl border bg-white px-4 py-3 text-xs sm:text-sm text-slate-800 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
                  phoneError
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                    : "border-slate-300 focus:border-blue-600 focus:ring-blue-500/20 dark:border-slate-700"
                }`}
              />
              {phoneError ? (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  {phoneError}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Our technicians will reach you at this number before visiting.
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700 active:scale-95 disabled:opacity-60"
              >
                <Save size={15} />
                <span>{savingProfile ? "Saving Changes..." : "Save Details"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: Security & Change Password */}
      {activeTab === "security" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Change Account Password
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Protect your customer account with a strong, secure password.
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-5">
            {/* Current Password */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Current Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  name="currentPassword"
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordChange}
                  required
                  placeholder="Enter your current password"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-11 text-xs sm:text-sm text-slate-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* New Password & Confirm Grid */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    name="newPassword"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    onBlur={() => {
                      if (!passwordForm.newPassword) return;
                      const check = validatePassword(passwordForm.newPassword);
                      setNewPasswordError(check.valid ? "" : check.message);
                    }}
                    required
                    placeholder="Minimum 6 characters"
                    className={`w-full rounded-xl border bg-white px-4 py-3 pr-11 text-xs sm:text-sm text-slate-800 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-white ${
                      newPasswordError
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                        : "border-slate-300 focus:border-blue-600 focus:ring-blue-500/20 dark:border-slate-700"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    required
                    placeholder="Re-type new password"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-11 text-xs sm:text-sm text-slate-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Password Requirement Notice */}
            {newPasswordError && (
              <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                {newPasswordError}
              </p>
            )}
            <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600 border border-slate-200/80 dark:bg-slate-800/60 dark:border-slate-700/60 dark:text-slate-300">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-white">
                <Lock size={14} className="text-blue-600 dark:text-blue-400" />
                <span>Password Requirements</span>
              </div>
              <ul className="mt-2 list-disc pl-5 space-y-1 text-slate-500 dark:text-slate-400">
                <li>At least 6 characters in length</li>
                <li>Different from your current password</li>
              </ul>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700 active:scale-95 disabled:opacity-60"
              >
                <KeyRound size={15} />
                <span>{savingPassword ? "Updating Password..." : "Update Password"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: Danger Zone / Delete Account */}
      {activeTab === "danger" && (
        <div className="rounded-2xl border border-red-200 bg-white p-6 sm:p-8 shadow-xs dark:border-red-900/60 dark:bg-slate-900">
          <div className="flex items-start gap-3.5 border-b border-red-100 dark:border-red-900/40 pb-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-red-950 dark:text-red-300">
                Danger Zone: Account Deletion
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Permanently delete your ServicePro customer account and remove all personal information.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-red-50/70 p-4 text-xs text-red-900 border border-red-200/80 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-200">
              <p className="font-bold">
                Please read this carefully before proceeding:
              </p>
              <ul className="mt-2 list-disc pl-5 space-y-1 text-red-800 dark:text-red-300">
                <li>You will immediately lose access to your customer portal and active bookings.</li>
                <li>All pending quotes, service requests, and review submissions will be dissociated or cancelled.</li>
                <li>This action is permanent and cannot be undone.</li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-3">
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Delete Account
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Requires current password confirmation for security.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmPassword("");
                  setShowDeleteModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-red-600/20 transition hover:bg-red-700 active:scale-95"
              >
                <Trash2 size={15} />
                <span>Delete My Account</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security Confirmation Modal for Account Deletion */}
      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
            onClick={() => {
              if (!deletingAccount) setShowDeleteModal(false);
            }}
          />

          {/* Modal Card */}
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-900/60 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <ShieldAlert size={20} />
                <h3
                  id="delete-account-title"
                  className="font-extrabold text-slate-900 dark:text-white text-base"
                >
                  Confirm Account Deletion
                </h3>
              </div>

              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteModal(false)}
                aria-label="Close deletion confirmation"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-500"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleDeleteAccountSubmit} className="mt-5 space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                This is your final confirmation. To confirm that you own this account, please enter your password below:
              </p>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Account Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showDeletePassword ? "text" : "password"}
                    value={deleteConfirmPassword}
                    onChange={(e) => setDeleteConfirmPassword(e.target.value)}
                    required
                    autoFocus
                    placeholder="Enter your current password"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-11 text-xs sm:text-sm text-slate-800 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeletePassword(!showDeletePassword)}
                    aria-label={showDeletePassword ? "Hide account password" : "Show account password"}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showDeletePassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setShowDeleteModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={deletingAccount || !deleteConfirmPassword}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-red-600/25 transition hover:bg-red-700 active:scale-95 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  <span>{deletingAccount ? "Deleting..." : "Permanently Delete"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
