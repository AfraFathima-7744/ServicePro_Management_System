import api from "./api";
import { notifyNotificationsChanged } from "./notificationService";

export const getMyInvoices = async () => {
  const response = await api.get("/invoices/my");
  return response.data;
};

export const getInvoiceDetails = async (invoiceId) => {
  const response = await api.get(`/invoices/${invoiceId}`);
  return response.data;
};

export const payInvoice = async (invoiceId, payload = {}) => {
  const body =
    typeof payload === "string" ? { method: payload } : { ...payload };
  const response = await api.patch(`/invoices/${invoiceId}/pay`, body);
  notifyNotificationsChanged();
  return response.data;
};

const parseAttachmentFilename = (headerValue, fallbackInvoiceNo) => {
  if (typeof headerValue === "string") {
    const match = /filename\*?=(?:UTF-8''|")?([^";\n]+)"?/i.exec(headerValue);
    if (match?.[1]) {
      const candidate = decodeURIComponent(match[1].trim()).replace(/["/\\]/g, "");
      if (candidate.toLowerCase().endsWith(".pdf")) {
        return candidate;
      }
    }
  }
  const safeRef = String(fallbackInvoiceNo || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `ServicePro-${safeRef || "Invoice"}.pdf`;
};

export const downloadInvoicePdf = async (invoiceId, fallbackInvoiceNo = "") => {
  try {
    const response = await api.get(`/invoices/${invoiceId}/pdf`, {
      responseType: "blob",
    });

    const filename = parseAttachmentFilename(
      response.headers?.["content-disposition"],
      fallbackInvoiceNo
    );

    const blob =
      response.data instanceof Blob
        ? response.data
        : new Blob([response.data], { type: "application/pdf" });

    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", filename);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => {
      window.URL.revokeObjectURL(blobUrl);
    }, 1000);

    return filename;
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) {
          err.response.data = parsed;
        }
      } catch {
        // ignore JSON parse errors
      }
    }
    throw err;
  }
};
