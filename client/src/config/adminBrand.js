export const BRAND_GRADIENT =
  "linear-gradient(135deg, #2563EB 0%, #7C3AED 55%, #06B6D4 100%)";

export const BRAND_GRADIENT_LIGHT =
  "linear-gradient(90deg, #60A5FA 0%, #A78BFA 50%, #22D3EE 100%)";

export const DISPLAY_FONT = "'Sora', system-ui, sans-serif";

export const gradientText = (gradient) => ({
  backgroundImage: gradient,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  color: "transparent",
  WebkitBoxDecorationBreak: "clone",
  boxDecorationBreak: "clone",
});

// Copy the file names EXACTLY as they appear in client/public/brand/
export const LOGO = {
  // The image that has a DARK background.
  // Used on dark areas: sidebar, login panel, and the mobile header in dark theme.
  onDark: "/brand/logo-on-light.png",
  // The image that has a WHITE background.
  // Used on the mobile header in light theme.
  onLight: "/brand/logo-on-dark.png",
};

export const COMPANY = {
  name: "ServicePro Verified Experts & Management",
  legal: "ServicePro Engineering Ltd.",
  terms:
    "This invoice serves as the official receipt for certified property maintenance work completed under ServicePro Quality Assurance. All workmanship is covered by our 30-Day Service Guarantee.",
};