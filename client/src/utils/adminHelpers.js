export const parseSkills = (text) => {
  const seen = new Set();
  return String(text || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => {
      const key = s.toLowerCase();
      if (!s || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

export const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(String(email).trim());

export const isValidPhone = (phone) => /^[0-9+\-\s]{7,15}$/.test(String(phone).trim());

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";