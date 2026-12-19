import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "servicepro-admin-theme";
const ThemeContext = createContext(null);

const readStored = () => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
};

export const ThemeProvider = ({ children }) => {
  // null means "follow the device setting"
  const [stored, setStored] = useState(readStored);
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => setSystemDark(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const isDark = stored ? stored === "dark" : systemDark;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  // Leaving the admin portal clears the theme, so other portals are never affected
  useEffect(() => () => document.documentElement.classList.remove("dark"), []);

  const toggle = useCallback(() => {
    const root = document.documentElement;
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 300);

    const next = isDark ? "light" : "dark";
    setStored(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable, the choice just won't be remembered */
    }
  }, [isDark]);

  const value = useMemo(
  () => ({ isDark, toggle, theme: isDark ? "dark" : "light", toggleTheme: toggle, setTheme: setStored }),
  [isDark, toggle]
);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () =>
  useContext(ThemeContext) || { isDark: false, theme: "light", toggle: () => {}, toggleTheme: () => {}, setTheme: () => {} };