import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import Button from "../../components/ui/Button";
import Logo from "../../components/branding/Logo";
import GradientCard from "../../components/admin/GradientCard";
import ThemeToggle from "../../components/admin/ThemeToggle";
import {
  BRAND_GRADIENT_LIGHT,
  DISPLAY_FONT,
  gradientText,
} from "../../config/adminBrand";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const AdminLogin = () => {
  const { user, loading, login, logout } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user?.role === "admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const loggedIn = await login(form.email.trim(), form.password);
      if (loggedIn.role !== "admin") {
        logout();
        toast.error("This portal is for administrators only.");
        return;
      }
      toast.success("Welcome back!");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-shell flex min-h-screen w-full min-w-0">
      <div className="keep-dark hidden w-1/2 flex-col justify-between bg-slate-900 p-12 lg:flex">
        <Logo theme="dark" size={52} tag={null} />

        <div>
          <h1
            className="text-4xl font-extrabold leading-[1.15] tracking-tight text-white xl:text-5xl"
            style={{ fontFamily: DISPLAY_FONT }}
          >
            Run your whole{" "}
            <span style={gradientText(BRAND_GRADIENT_LIGHT)}>service business</span>{" "}
            from one place.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-400">
            Manage your catalog, quotations, bookings, invoices and reports in a
            single admin portal.
          </p>
        </div>

        <p className="text-xs text-slate-500">Admin Portal</p>
      </div>

      <div className="relative flex w-full min-w-0 items-center justify-center bg-slate-50 p-6 lg:w-1/2">
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>

        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="lg:hidden">
            <Logo theme={isDark ? "dark" : "light"} size={40} tag={null} />
          </div>

          <GradientCard lift={false} glow="lg" className="w-full">
            <div className="p-8">
              <h2 className="text-xl font-bold text-slate-900">Admin sign in</h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your administrator credentials.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="admin@example.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Password</label>
                  <input
                    type="password"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Signing in..." : "Sign in"}
                </Button>
              </form>
            </div>
          </GradientCard>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;