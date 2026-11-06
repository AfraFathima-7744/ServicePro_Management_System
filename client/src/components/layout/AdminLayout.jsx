import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { CalendarDays, ClipboardList, FileText, Inbox, LayoutDashboard, LogOut, Package, Receipt, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Button from "../ui/Button";
import Logo from "../branding/Logo";
import ThemeToggle from "../admin/ThemeToggle";
import { useTheme } from "../../context/ThemeContext";


const navItems = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/sop-templates", label: "SOP Templates", icon: ClipboardList },
  { to: "/admin/requests", label: "Requests", icon: Inbox },
  { to: "/admin/quotations", label: "Quotations", icon: FileText },
  { to: "/admin/bookings", label: "Bookings", icon: CalendarDays },
  { to: "/admin/invoices", label: "Invoices", icon: Receipt },
];


const comingSoon = ["Reports"];

const AdminLayout = () => {
  const { isDark } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="keep-dark hidden w-64 shrink-0 flex-col bg-slate-900 md:flex">
        <div className="border-b border-slate-800 px-6 py-5">
          <Logo theme={isDark ? "dark" : "light"} size={32} tag={null} />
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}

          <p className="px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Coming soon
          </p>
          {comingSoon.map((label) => (
            <div
              key={label}
              className="cursor-not-allowed rounded-lg px-3 py-2 text-sm text-slate-500"
            >
              {label}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-8">
          <div className="md:hidden">
            <Logo theme="light" size={32} tag={null} />
          </div>
          <p className="hidden text-sm text-slate-500 md:block">
            Signed in as{" "}
            <span className="font-semibold text-slate-900">
              {user?.firstName} {user?.lastName}
            </span>
          </p>
            <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button variant="outline" onClick={handleLogout} className="gap-2">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
          
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>

        <main className="flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;