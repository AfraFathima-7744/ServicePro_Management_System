import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { registerUser } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { getDashboardPath } from "../../utils/roles";
import ThemeToggle from "../../components/common/ThemeToggle";
import Logo from "../../components/common/Logo";
import {
  validateEmail,
  validatePassword,
  validatePhone,
} from "../../utils/validation";
import {
  User,
  Mail,
  Phone,
  Lock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";

const Register = () => {
  const navigate = useNavigate();
  const { user, login } = useAuth();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validateSingleField = (name, value, nextForm = formData) => {
    if (name === "firstName") {
      return value.trim() ? "" : "First name is required.";
    }
    if (name === "lastName") {
      return value.trim() ? "" : "Last name is required.";
    }
    if (name === "email") {
      const check = validateEmail(value);
      return check.valid ? "" : check.message;
    }
    if (name === "phone") {
      const check = validatePhone(value, { required: false });
      return check.valid ? "" : check.message;
    }
    if (name === "password") {
      const check = validatePassword(value);
      return check.valid ? "" : check.message;
    }
    if (name === "confirmPassword") {
      if (!value) return "Please confirm your password.";
      return value === nextForm.password ? "" : "Passwords do not match.";
    }
    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextForm = {
      ...formData,
      [name]: value,
    };
    setFormData(nextForm);
    setFieldErrors((prev) => {
      if (!prev[name] && !(name === "password" && prev.confirmPassword)) {
        return prev;
      }
      const nextErrors = { ...prev, [name]: validateSingleField(name, value, nextForm) };
      if (name === "password" && prev.confirmPassword) {
        nextErrors.confirmPassword = validateSingleField(
          "confirmPassword",
          nextForm.confirmPassword,
          nextForm
        );
      }
      return nextErrors;
    });
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => ({
      ...prev,
      [name]: validateSingleField(name, value, formData),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const errors = {
      firstName: validateSingleField("firstName", formData.firstName),
      lastName: validateSingleField("lastName", formData.lastName),
      email: validateSingleField("email", formData.email),
      phone: validateSingleField("phone", formData.phone),
      password: validateSingleField("password", formData.password),
      confirmPassword: validateSingleField("confirmPassword", formData.confirmPassword),
    };
    setFieldErrors(errors);

    const firstError = Object.values(errors).find(Boolean);
    if (firstError) {
      setError(firstError);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password,
      };
      const data = await registerUser(payload);

      // Save token to localStorage
      localStorage.setItem("token", data.token);

      // Update auth context
      login(data.user);

      // Redirect to customer dashboard
      navigate("/customer/dashboard");
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Registration failed. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#0b0f19] font-sans transition-colors duration-200">
      {/* Left Brand Column (Hidden on mobile) */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-900 via-slate-900 to-indigo-950 p-12 text-white lg:flex">
        {/* Background Vector Accents */}
        <div className="pointer-events-none absolute inset-0 -z-0">
          <div className="absolute top-10 right-10 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
          <svg
            className="absolute inset-0 h-full w-full opacity-10"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="register-grid"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1" fill="#ffffff" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#register-grid)" />
          </svg>
        </div>

        {/* Brand Logo */}
        <div className="relative z-10">
          <Link
            to="/"
            className="inline-flex items-center transition-transform hover:scale-[1.02] active:scale-[0.98]"
            title="ServicePro - Verified Experts"
          >
            <Logo size="lg" forceTheme="dark" className="h-10 sm:h-11" />
          </Link>
        </div>

        {/* Benefits List */}
        <div className="relative z-10 my-auto max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-blue-200 backdrop-blur-md">
            <Sparkles size={13} className="text-amber-300" />
            <span>Join ServicePro Today</span>
          </div>

          <h2 className="mt-4 text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            Everything your home needs, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-300 to-emerald-400">
              at your fingertips.
            </span>
          </h2>

          <div className="mt-8 space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/20 text-blue-400 shrink-0">
                <ShieldCheck size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">
                  Certified Technician Network
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Pre-screened professionals with background verification and modern tools.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">
                  Transparent Digital Quotes
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Review itemized cost breakdowns before committing to any service booking.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Guarantee */}
        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={16} className="text-blue-400" />
          <span>100% Free Account • No Membership Fees</span>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="relative flex flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:px-20 xl:px-24">
        {/* Floating Theme Toggle in top-right */}
        <div className="absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-sm sm:max-w-md">
          {/* Mobile Logo */}
          <div className="mb-6 lg:hidden">
            <Link
              to="/"
              className="inline-flex items-center transition-transform hover:scale-[1.02] active:scale-[0.98]"
              title="ServicePro - Verified Experts"
            >
              <Logo size="md" className="h-9 sm:h-10" />
            </Link>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Create an account
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Get started with seamless property maintenance in Sri Lanka.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  First Name
                </label>
                <div className="relative flex items-center">
                  <User size={16} className="absolute left-3 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Kasun"
                    className={`w-full rounded-xl border bg-white py-3 pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:ring-2 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 ${
                      fieldErrors.firstName
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                        : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700"
                    }`}
                    required
                  />
                </div>
                {fieldErrors.firstName && (
                  <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                    {fieldErrors.firstName}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Last Name
                </label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Perera"
                  className={`w-full rounded-xl border bg-white py-3 px-3 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:ring-2 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 ${
                    fieldErrors.lastName
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                      : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700"
                  }`}
                  required
                />
                {fieldErrors.lastName && (
                  <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                    {fieldErrors.lastName}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail size={16} className="absolute left-3 text-slate-400 pointer-events-none" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="name@example.com"
                  className={`w-full rounded-xl border bg-white py-3 pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:ring-2 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 ${
                    fieldErrors.email
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                      : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700"
                  }`}
                  required
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Phone Number <span className="text-slate-400 normal-case font-normal">(optional)</span>
              </label>
              <div className="relative flex items-center">
                <Phone size={16} className="absolute left-3 text-slate-400 pointer-events-none" />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="077 123 4567 or +94 77 123 4567"
                  className={`w-full rounded-xl border bg-white py-3 pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:ring-2 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 ${
                    fieldErrors.phone
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                      : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700"
                  }`}
                />
              </div>
              {fieldErrors.phone && (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock size={16} className="absolute left-3 text-slate-400 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Min 6 characters"
                  className={`w-full rounded-xl border bg-white py-3 pr-10 pl-9 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:ring-2 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 ${
                    fieldErrors.password
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                      : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700"
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Confirm Password
              </label>
              <div className="relative flex items-center">
                <Lock size={16} className="absolute left-3 text-slate-400 pointer-events-none" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Re-enter password"
                  className={`w-full rounded-xl border bg-white py-3 pr-10 pl-9 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:ring-2 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 ${
                    fieldErrors.confirmPassword
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                      : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700"
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-700 hover:shadow-lg disabled:opacity-50 mt-2"
            >
              <span>{loading ? "Creating account..." : "Complete Registration"}</span>
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Already registered?{" "}
            <Link to="/login" className="font-bold text-blue-600 dark:text-blue-400 hover:underline">
              Sign in to account
            </Link>
          </p>

          <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 text-center">
            <Link to="/" className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">
              ← Return to Homepage
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
