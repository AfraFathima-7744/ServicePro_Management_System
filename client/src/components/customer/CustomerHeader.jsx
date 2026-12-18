import { Link } from "react-router-dom";
import {
  Home,
  Wrench,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import ThemeToggle from "../common/ThemeToggle";
import NotificationBell from "../common/NotificationBell";
import Logo from "../common/Logo";

const CustomerHeader = ({ onToggleMenu, isMenuOpen = false }) => {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5 backdrop-blur-md transition-all shadow-xs dark:border-slate-800/80 dark:bg-slate-900/90 print:hidden">
      {/* Left side: Mobile Toggle Button + Title */}
      <div className="flex items-center gap-3">
        {/* Mobile / Tablet Toggle Hamburger Button */}
        <button
          type="button"
          onClick={onToggleMenu}
          className="flex lg:hidden items-center justify-center h-10 w-10 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-blue-400 cursor-pointer"
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Small screen mobile brand mark */}
        <Link
          to="/"
          className="flex lg:hidden items-center transition-transform hover:scale-105 active:scale-95"
          title="Return to Public Homepage"
        >
          <Logo variant="mark" size="sm" className="h-8 w-8" />
        </Link>

        <div>
          <span className="block text-sm sm:text-base lg:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
            Customer Portal
          </span>
          <p className="hidden md:block text-xs text-slate-500 dark:text-slate-400">
            Track service requests, quotes & invoices in real time
          </p>
        </div>
      </div>

      {/* Right side: Services Catalog (sm+) + Home + Notification Bell + Theme Toggle + User Card */}
      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          to="/services"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 active:scale-95"
          title="Browse Services Catalog"
        >
          <Wrench size={15} />
          <span>Services Catalog</span>
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 active:scale-95"
          title="Home"
          aria-label="Home"
        >
          <Home size={15} />
          <span className="hidden md:inline">Homepage</span>
        </Link>

        {/* Notification Bell + Theme Toggle */}
        <NotificationBell />
        <ThemeToggle />

        <Link
          to="/customer/profile"
          className="flex items-center gap-2.5 border-l border-slate-200 dark:border-slate-800 pl-2.5 sm:pl-3 group"
          title="View & Edit Profile"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 text-xs font-bold text-white shadow-xs group-hover:ring-2 group-hover:ring-blue-500/30 transition">
            {user?.firstName ? user.firstName[0].toUpperCase() : "C"}
          </div>
          <div className="hidden xl:block text-left">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition truncate max-w-[120px]">
              {user ? `${user.firstName} ${user.lastName}` : "Customer"}
            </p>
            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
              <ShieldCheck size={11} className="text-emerald-500" />
              Verified Account
            </span>
          </div>
        </Link>
      </div>
    </header>
  );
};

export default CustomerHeader;
