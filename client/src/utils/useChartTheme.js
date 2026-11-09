import { useTheme } from "../context/ThemeContext";

export const useChartTheme = () => {
  const { isDark } = useTheme();
  return {
    grid: isDark ? "#2A3A52" : "#E2E8F0",
    axis: {
      tickLine: false,
      axisLine: false,
      tick: { fill: isDark ? "#94A3B8" : "#64748B", fontSize: 12 },
    },
    tooltip: {
      background: isDark ? "#1B2740" : "#FFFFFF",
      border: `1px solid ${isDark ? "#2A3A52" : "#E2E8F0"}`,
      borderRadius: 8,
      color: isDark ? "#F1F5F9" : "#0F172A",
    },
  };
};