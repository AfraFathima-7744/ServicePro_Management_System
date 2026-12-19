const EMAIL_REGEX =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;

export const validateEmail = (value, { required = true } = {}) => {
  const trimmed = typeof value === "string" ? value.trim() : "";

  if (!trimmed) {
    return required
      ? { valid: false, message: "Email address is required.", value: "" }
      : { valid: true, message: "", value: "" };
  }

  if (
    trimmed.length > 254 ||
    trimmed.includes("..") ||
    !EMAIL_REGEX.test(trimmed)
  ) {
    return {
      valid: false,
      message: "Please enter a valid email address (e.g., name@example.com).",
      value: trimmed,
    };
  }

  return { valid: true, message: "", value: trimmed.toLowerCase() };
};

export const validatePhone = (value, { required = false } = {}) => {
  const trimmed = typeof value === "string" ? value.trim() : "";

  if (!trimmed) {
    return required
      ? { valid: false, message: "Phone number is required.", value: "" }
      : { valid: true, message: "", value: "" };
  }

  if (!/^\+?[0-9\s\-().]+$/.test(trimmed)) {
    return {
      valid: false,
      message:
        "Phone number can only contain digits, spaces, +, -, and parentheses.",
      value: trimmed,
    };
  }

  const compact = trimmed.replace(/[\s\-().]/g, "");

  let isValidFormat;
  if (compact.startsWith("+94")) {
    isValidFormat = /^\+94\d{9}$/.test(compact);
  } else if (compact.startsWith("+")) {
    isValidFormat = /^\+[1-9]\d{7,14}$/.test(compact);
  } else if (compact.startsWith("0")) {
    isValidFormat = /^0\d{9}$/.test(compact);
  } else {
    isValidFormat = /^[1-9]\d{8,14}$/.test(compact);
  }

  if (!isValidFormat) {
    return {
      valid: false,
      message:
        "Please enter a valid phone number (e.g., 077 123 4567 or +94 77 123 4567).",
      value: trimmed,
    };
  }

  return { valid: true, message: "", value: trimmed };
};

export const validatePassword = (value) => {
  const password = typeof value === "string" ? value : "";

  if (!password) {
    return { valid: false, message: "Password is required." };
  }
  if (password.length < 6) {
    return {
      valid: false,
      message: "Password must be at least 6 characters long.",
    };
  }
  if (password.length > 128) {
    return {
      valid: false,
      message: "Password cannot exceed 128 characters.",
    };
  }

  return { valid: true, message: "" };
};
