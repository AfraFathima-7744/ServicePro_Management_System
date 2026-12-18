import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";

const ThemeToggle = ({
  className = "",
  variant = "button", // "button" | "menu-item"
}) => {
  const { isDark, toggleTheme } = useTheme();

  if (variant === "menu-item") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all duration-200 ${
          isDark
            ? "text-slate-300 hover:bg-slate-800 hover:text-white"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        } ${className}`}
        aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
              isDark
                ? "bg-indigo-950/80 text-cyan-400 ring-1 ring-cyan-500/30"
                : "bg-amber-100 text-amber-600"
            }`}
          >
            {isDark ? <Moon size={15} /> : <Sun size={15} />}
          </div>
          <span>{isDark ? "Dark Theme" : "Light Theme"}</span>
        </div>

        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
            isDark
              ? "bg-slate-800 text-cyan-400 border border-cyan-500/30"
              : "bg-slate-200 text-slate-700"
          }`}
        >
          {isDark ? "Dark" : "Light"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`group relative inline-flex items-center gap-2 rounded-xl border p-2 transition-all duration-300 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
        isDark
          ? "border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:bg-slate-800 hover:text-cyan-300 shadow-sm shadow-cyan-950/20"
          : "border-slate-200/90 bg-white/90 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 shadow-xs"
      } ${className}`}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
    >
      <div className="relative flex h-5 w-5 items-center justify-center">
        {/* Sun Icon */}
        <Sun
          size={18}
          className={`transform transition-all duration-300 ${
            isDark
              ? "rotate-90 scale-0 opacity-0 absolute"
              : "rotate-0 scale-100 opacity-100 text-amber-500"
          }`}
        />

        {/* Moon Icon */}
        <Moon
          size={17}
          className={`transform transition-all duration-300 ${
            isDark
              ? "rotate-0 scale-100 opacity-100 text-cyan-400"
              : "-rotate-90 scale-0 opacity-0 absolute"
          }`}
        />
      </div>
    </button>
  );
};

export default ThemeToggle;

