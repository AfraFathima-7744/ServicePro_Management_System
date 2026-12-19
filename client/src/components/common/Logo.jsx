import { Link } from "react-router-dom";
import logoLight from "../../assets/images/logo-light.png";
import logoDark from "../../assets/images/logo-dark.png";
import logoMarkLight from "../../assets/images/logo-mark-light.png";
import logoMarkDark from "../../assets/images/logo-mark-dark.png";

/**
 * ServicePro Logo Component
 *
 * Supports:
 * - Automatic Light / Dark mode switching via Tailwind CSS
 * - Explicit forceTheme ("light" | "dark") for dark containers (e.g. Footer, Dark hero columns)
 * - Multiple variants: "full" (emblem + typography) or "mark" (icon emblem only)
 * - Preset sizes ("sm", "md", "lg", "xl") or custom classes
 * - Content-hashed asset imports to prevent browser caching staleness
 * - Exact CSS aspect-ratio locking to prevent any layout shift between themes
 * - Optional link wrapper to homepage
 */
const Logo = ({
  variant = "full", // "full" | "mark"
  size = "md", // "sm" | "md" | "lg" | "xl" | "custom"
  className = "",
  forceTheme = null, // "light" | "dark" | null
  asLink = false,
  to = "/",
  alt = "ServicePro - Verified Experts",
}) => {
  // Height presets for "full" logo (proportions: ~5.08:1 width-to-height)
  const fullSizeClasses = {
    xs: "h-6 w-auto",
    sm: "h-7 sm:h-8 w-auto",
    md: "h-8 sm:h-9 xl:h-10 w-auto",
    lg: "h-10 sm:h-11 xl:h-12 w-auto",
    xl: "h-12 sm:h-14 xl:h-16 w-auto",
  };

  // Size presets for "mark" icon (proportions: ~1.03:1)
  const markSizeClasses = {
    xs: "h-6 w-6",
    sm: "h-8 w-8",
    md: "h-9 w-9 xl:h-10 xl:w-10",
    lg: "h-11 w-11 xl:h-12 xl:w-12",
    xl: "h-14 w-14 xl:h-16 xl:w-16",
  };

  const chosenSizeClass =
    size === "custom"
      ? ""
      : variant === "mark"
      ? markSizeClasses[size] || markSizeClasses.md
      : fullSizeClasses[size] || fullSizeClasses.md;

  const lightSrc = variant === "mark" ? logoMarkLight : logoLight;
  const darkSrc = variant === "mark" ? logoMarkDark : logoDark;

  const intrinsicWidth = variant === "mark" ? 183 : 900;
  const intrinsicHeight = 177;
  const aspectRatio = variant === "mark" ? "183 / 177" : "900 / 177";

  // Content rendering based on forceTheme or dynamic dark-mode classes
  const renderImages = () => {
    const commonProps = {
      alt,
      width: intrinsicWidth,
      height: intrinsicHeight,
      style: { aspectRatio },
      loading: "eager",
    };

    if (forceTheme === "light") {
      return (
        <img
          src={lightSrc}
          {...commonProps}
          className={`object-contain transition-transform duration-200 ${chosenSizeClass} ${className}`}
        />
      );
    }

    if (forceTheme === "dark") {
      return (
        <img
          src={darkSrc}
          {...commonProps}
          className={`object-contain transition-transform duration-200 ${chosenSizeClass} ${className}`}
        />
      );
    }

    // Default: Responsive CSS Theme switching (zero-flicker between light & dark)
    return (
      <>
        <img
          src={lightSrc}
          {...commonProps}
          className={`block dark:hidden object-contain transition-transform duration-200 ${chosenSizeClass} ${className}`}
        />
        <img
          src={darkSrc}
          {...commonProps}
          className={`hidden dark:block object-contain transition-transform duration-200 ${chosenSizeClass} ${className}`}
        />
      </>
    );
  };

  if (asLink) {
    return (
      <Link
        to={to}
        className="group inline-flex items-center transition-transform hover:opacity-95 active:scale-[0.98]"
        title="ServicePro - Verified Experts"
      >
        {renderImages()}
      </Link>
    );
  }

  return <div className="inline-flex items-center">{renderImages()}</div>;
};

export default Logo;
