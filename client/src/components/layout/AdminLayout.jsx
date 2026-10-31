import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LogOut, Package, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Button from "../ui/Button";
import Logo from "../branding/Logo";

const comingSoon = [
  "SOP Templates",
  "Requests",
  "Quotations",
  "Bookings",
  "Invoices",
  "Reports",
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 md:flex">
        <div className="border-b border-slate-800 px-6 py-5">
          <Logo theme="dark" size={40} />
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          <NavLink
            to="/admin/catalog"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <Package className="h-4 w-4" />
            Catalog
          </NavLink>

                    <NavLink
            to="/admin/users"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <Users className="h-4 w-4" />
            Users
          </NavLink>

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
          <Button variant="outline" onClick={handleLogout} className="gap-2">
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;