const normalizeStatusKey = (status) =>
  String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

const compactStatusKey = (status) =>
  String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

const isCompletedStatus = (status) => compactStatusKey(status) === "completed";

const escapeRegex = (value) =>
  String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const resolveQuotationAmount = (quote) => {
  if (!quote) return null;

  if (
    quote.amount !== undefined &&
    quote.amount !== null &&
    Number.isFinite(Number(quote.amount)) &&
    Number(quote.amount) > 0
  ) {
    return Number(quote.amount);
  }

  if (Array.isArray(quote.items) && quote.items.length > 0) {
    const subtotal = quote.items.reduce(
      (sum, item) => sum + Number(item.qty || 1) * Number(item.unitPrice || 0),
      0
    );
    const discountPercent = Number(quote.discountPercent || 0);
    const taxPercent = Number(quote.taxPercent || 0);
    const afterDiscount = Math.max(
      0,
      subtotal - (subtotal * discountPercent) / 100
    );
    return (
      Math.round((afterDiscount + (afterDiscount * taxPercent) / 100) * 100) /
      100
    );
  }

  if (quote.amount === 0) return 0;
  return null;
};

const isQuotationDateExpired = (validUntil, now = new Date()) => {
  if (!validUntil) return false;
  const expiry = new Date(validUntil);
  if (Number.isNaN(expiry.getTime())) return false;
  expiry.setHours(23, 59, 59, 999);
  return now > expiry;
};

const isSafeHttpOrDataImageUrl = (
  value,
  { allowDataImage = false, allowBareDomain = false } = {}
) => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return true;

  if (/^(javascript|vbscript|data):/i.test(trimmed)) {
    if (
      allowDataImage &&
      /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
        trimmed
      )
    ) {
      return true;
    }
    return false;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return true;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }

  if (
    allowBareDomain &&
    /^[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:\/[^\s]*)?$/.test(trimmed)
  ) {
    return true;
  }

  return false;
};

const hasValidImageSignature = (buffer, mimetype = "") => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 3) {
    return false;
  }

  const mime = String(mimetype || "").toLowerCase();
  const isJpeg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.length >= 12 &&
    buffer.slice(0, 4).toString("ascii") === "RIFF" &&
    buffer.slice(8, 12).toString("ascii") === "WEBP";

  if (mime === "image/jpeg" || mime === "image/jpg") return isJpeg;
  if (mime === "image/png") return isPng;
  if (mime === "image/webp") return isWebp;
  return isJpeg || isPng || isWebp;
};

module.exports = {
  normalizeStatusKey,
  compactStatusKey,
  isCompletedStatus,
  escapeRegex,
  resolveQuotationAmount,
  isQuotationDateExpired,
  isSafeHttpOrDataImageUrl,
  hasValidImageSignature,
};
