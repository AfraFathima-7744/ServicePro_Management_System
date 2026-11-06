import { useId, useState } from "react";
import {
  BRAND_GRADIENT,
  BRAND_GRADIENT_LIGHT,
  DISPLAY_FONT,
  LOGO,
  gradientText,
} from "../../config/adminBrand";

export const LogoMark = ({ size = 40 }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const fillId = `sp-fill-${uid}`;
  const shineId = `sp-shine-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
      style={{ filter: "drop-shadow(0 6px 14px rgba(99,102,241,0.45))" }}
    >
      <defs>
        <linearGradient id={fillId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2563EB" />
          <stop offset="0.55" stopColor="#7C3AED" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>
        <linearGradient id={shineId} x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${fillId})`} />
      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${shineId})`} />
      <path
        d="M31.5 15.5C31.5 11.8 16.5 11.8 16.5 18.6C16.5 25.4 31.5 22.6 31.5 29.4C31.5 36.2 16.5 36.2 16.5 32.5"
        stroke="#ffffff"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="35.5" cy="12.5" r="3.2" fill="#ffffff" />
    </svg>
  );
};

const Tag = ({ tag }) =>
  tag ? (
    <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
      {tag}
    </p>
  ) : null;

const Logo = ({ theme = "dark", size = 40, tag = "Admin Portal" }) => {
  const dark = theme === "dark";
  const [imageFailed, setImageFailed] = useState(false);
  const src = dark ? LOGO.onDark : LOGO.onLight;
  const useImage = Boolean(src) && !imageFailed;

  if (useImage && LOGO.type === "full") {
    return (
      <div>
        <img
          src={src}
          alt="ServicePro"
          style={{ height: size }}
          className="w-auto select-none"
          draggable={false}
          onError={() => setImageFailed(true)}
        />
        <Tag tag={tag} />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {useImage ? (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          style={{ height: size, width: size }}
          className="shrink-0 object-contain"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <LogoMark size={size} />
      )}
      <div className="leading-none">
        <p
          className="font-extrabold tracking-tight"
          style={{ fontFamily: DISPLAY_FONT, fontSize: Math.round(size * 0.55) }}
        >
          <span style={{ color: dark ? "#ffffff" : "#0F172A" }}>Service</span>
          <span style={gradientText(dark ? BRAND_GRADIENT_LIGHT : BRAND_GRADIENT)}>Pro</span>
        </p>
        <Tag tag={tag} />
      </div>
    </div>
  );
};

export default Logo;