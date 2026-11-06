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

// "full" = symbol + name in one image. "mark" = symbol only (the ServicePro text is added beside it).
export const LOGO = {
  type: "full",
  onDark: "/brand/logo-on-dark.svg",
  onLight: "/brand/logo-on-light.svg",
};