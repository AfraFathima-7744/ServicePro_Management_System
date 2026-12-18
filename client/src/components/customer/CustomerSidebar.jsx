import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  FileCheck2,
  CalendarDays,
  ReceiptText,
  Star,
  UserCircle,
  LogOut,
  ChevronRight,
  PlusCircle,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import ThemeToggle from "../common/ThemeToggle";
import Logo from "../common/Logo";

const CustomerSidebar = ({ isOpen = false, onClose = () => {} }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const menuItems = [
    { name: "Dashboard", path: "/customer/dashboard", icon: LayoutDashboard },
    { name: "My Requests", path: "/customer/requests", icon: FileText },
    { name: "Quotations", path: "/customer/quotations", icon: FileCheck2 },
    { name: "Bookings", path: "/customer/bookings", icon: CalendarDays },
    { name: "Invoices", path: "/customer/invoices", icon: ReceiptText },
    { name: "Reviews", path: "/customer/reviews", icon: Star },
    { name: "Profile", path: "/customer/profile", icon: UserCircle },
  ];

  const handleLogout = () => {
    onClose();
    logout();
    navigate("/login");
  };

  const handleNavClick = () => {
    onClose();
  };

  // Reusable Sidebar Internal Content
  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-5 sm:px-6 py-4 sm:py-5 dark:border-slate-800">
        <Link
          to="/"
          onClick={handleNavClick}
          className="group flex items-center transition-transform hover:scale-[1.02] active:scale-[0.98]"
          title="Return to Public Homepage"
        >
          <Logo size="md" />
        </Link>

        {isMobile && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white cursor-pointer active:scale-95"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Quick Action Button */}
      <div className="px-4 pt-4 pb-2">
        <Link
          to="/customer/requests/new"
          onClick={handleNavClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:from-blue-700 hover:to-cyan-700 hover:shadow-lg active:scale-95"
        >
          <PlusCircle size={16} />
          <span>New Service Request</span>
        </Link>
      </div>

      {/* Navigation Links Scrollable Area */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-3">
        <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Management
        </div>

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={handleNavClick}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all duration-200 ${
                  isActive
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Icon
                      size={17}
                      className={
                        isActive
                          ? "text-white"
                          : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
                      }
                    />
                    <span>{item.name}</span>
                  </div>
                  <ChevronRight
                    size={14}
                    className={`transition-transform duration-200 ${
                      isActive
                        ? "text-white/80 translate-x-0.5"
                        : "text-slate-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 dark:text-slate-600"
                    }`}
                  />
                </>
              )}
            </NavLink>
          );
        })}

        {/* Theme Switcher in Sidebar Navigation */}
        <div className="pt-4 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Appearance
        </div>
        <ThemeToggle variant="menu-item" />
      </nav>

      {/* Logout */}
      <div className="border-t border-slate-200/80 p-4 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40">
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200/80 bg-red-50/70 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 hover:text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/50"
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar (Visible on screens >= lg) */}
      <aside className="hidden lg:flex lg:w-64 xl:w-72 flex-col min-h-screen border-r border-slate-200/90 bg-white sticky top-0 h-screen overflow-hidden shrink-0 z-30 dark:border-slate-800 dark:bg-slate-900 print:hidden">
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer Backdrop Overlay */}
      <div
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 lg:hidden print:hidden ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Mobile Off-Canvas Slide-over Drawer (Visible on screens < lg when opened) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 sm:w-80 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-in-out lg:hidden dark:border-slate-800 dark:bg-slate-900 print:hidden ${
          isOpen ? "translate-x-0 pointer-events-auto" : "-translate-x-full pointer-events-none"
        }`}
        aria-label="Customer Mobile Navigation Menu"
        aria-hidden={!isOpen}
      >
        {renderNavContent(true)}
      </aside>
    </>
  );
};

export default CustomerSidebar;
