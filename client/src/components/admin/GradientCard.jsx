import { BRAND_GRADIENT } from "../../config/adminBrand";

const GradientCard = ({ children, className = "", lift = true, glow = "md" }) => (
  <div
    className={`rounded-2xl p-[2px] transition-transform duration-300 ${
      lift ? "hover:-translate-y-1" : ""
    } ${className}`}
    style={{
      background: BRAND_GRADIENT,
      boxShadow:
        glow === "lg"
          ? "0 28px 60px -14px rgba(99,102,241,0.5)"
          : "0 12px 28px -10px rgba(99,102,241,0.4)",
    }}
  >
    <div className="h-full rounded-[14px] bg-white">{children}</div>
  </div>
);

export default GradientCard;