import { useState } from "react";
import { Link, Navigate, useNavigate, useLocation } from "react-router-dom";
import { loginUser } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { getDashboardPath } from "../../utils/roles";
import ThemeToggle from "../../components/common/ThemeToggle";
import Logo from "../../components/common/Logo";
import { validateEmail } from "../../utils/validation";
import {
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  Star,
  Sparkles,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login } = useAuth();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const rawRedirect = new URLSearchParams(location.search).get("redirect");
  const safeRedirect =
    rawRedirect &&
    rawRedirect.startsWith("/") &&
    !rawRedirect.startsWith("//") &&
    !rawRedirect.startsWith("/\\")
      ? rawRedirect
      : "";

  // If already logged in, redirect
  if (user) {
    return <Navigate to={safeRedirect || getDashboardPath(user.role)} replace />;
  }

  const validateField = (name, value) => {
    if (name === "email") {
      const check = validateEmail(value);
      return check.valid ? "" : check.message;
    }
    if (name === "password") {
      return value ? "" : "Password is required.";
    }
    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const errors = {
      email: validateField("email", formData.email),
      password: validateField("password", formData.password),
    };
    setFieldErrors(errors);

    const firstError = Object.values(errors).find(Boolean);
    if (firstError) {
      setError(firstError);
      return;
    }

    setLoading(true);

    try {
      const data = await loginUser({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });
      localStorage.setItem("token", data.token);
      login(data.user);
      navigate(safeRedirect || getDashboardPath(data.user.role));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Login failed. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#0b0f19] font-sans transition-colors duration-200">
      {/* Left Brand Showcase Column (Hidden on mobile) */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-900 via-slate-900 to-indigo-950 p-12 text-white lg:flex">
        {/* Vector Background Accents */}
        <div className="pointer-events-none absolute inset-0 -z-0">
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="absolute bottom-10 right-10 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
          <svg
            className="absolute inset-0 h-full w-full opacity-10"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="login-grid"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1" fill="#ffffff" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#login-grid)" />
          </svg>
        </div>

        {/* Top Brand Logo */}
        <div className="relative z-10">
          <Link
            to="/"
            className="inline-flex items-center transition-transform hover:scale-[1.02] active:scale-[0.98]"
            title="ServicePro - Verified Experts"
          >
            <Logo size="lg" forceTheme="dark" className="h-10 sm:h-11" />
          </Link>
        </div>

        {/* Middle Visual Testimonial & Image Frame */}
        <div className="relative z-10 my-auto max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-blue-200 backdrop-blur-md">
            <Sparkles size={13} className="text-amber-300" />
            <span>Customer Portal</span>
          </div>

          <h2 className="mt-4 text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            Reliable Services, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-300 to-emerald-400">
              Transparently Managed.
            </span>
          </h2>

          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Log in to track existing service requests, approve transparent
            quotations, schedule appointments, and review certified technicians.
          </p>

          {/* Testimonial Snippet Card */}
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md">
            <div className="flex items-center gap-1 text-amber-400 text-xs">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={14} className="fill-amber-400 text-amber-400" />
              ))}
              <span className="ml-2 font-bold text-white">4.9 / 5 Rating</span>
            </div>
            <p className="mt-3 text-xs italic text-slate-200 leading-relaxed">
              "The digital quotation acceptance and technician tracking made my AC repair completely stress-free."
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-blue-300">
              <CheckCircle2 size={13} className="text-emerald-400" />
              <span>Verified Homeowner, Colombo</span>
            </div>
          </div>
        </div>

        {/* Bottom Guarantee */}
        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={16} className="text-blue-400" />
          <span>100% Secure SSL Encrypted Session</span>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="relative flex flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:px-20 xl:px-24">
        {/* Floating Theme Toggle in top-right */}
        <div className="absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-sm sm:max-w-md">
          {/* Mobile Logo Only */}
          <div className="mb-8 lg:hidden">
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
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Enter your credentials to access your customer dashboard.
            </p>
          </div>

          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail
                  size={18}
                  className="absolute left-3.5 text-slate-400 pointer-events-none"
                />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="name@example.com"
                  className={`w-full rounded-xl border bg-white py-3.5 pr-4 pl-11 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:ring-2 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 ${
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
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Password
                </label>
              </div>
              <div className="relative flex items-center">
                <Lock
                  size={18}
                  className="absolute left-3.5 text-slate-400 pointer-events-none"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border bg-white py-3.5 pr-11 pl-11 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:ring-2 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 ${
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
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-700 hover:shadow-lg disabled:opacity-50"
            >
              <span>{loading ? "Signing in..." : "Sign In to Dashboard"}</span>
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Don&apos;t have an account yet?{" "}
            <Link
              to="/register"
              className="font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Create customer account
            </Link>
          </p>

          <div className="mt-6 pt-6 border-t border-slate-200/80 dark:border-slate-800 text-center">
            <Link to="/" className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">
              ← Return to Homepage
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
