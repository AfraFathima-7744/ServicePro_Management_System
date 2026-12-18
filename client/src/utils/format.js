import electricalImg from "../assets/images/electrical.jpg";
import plumbingImg from "../assets/images/plumbing.jpg";
import cleaningImg from "../assets/images/cleaning.jpg";
import maintenanceImg from "../assets/images/maintenance.jpg";

export const categoryFallbackImages = {
  Electrical: electricalImg,
  "Electrical & Security": electricalImg,
  Security: electricalImg,
  Plumbing: plumbingImg,
  Cleaning: cleaningImg,
  Maintenance: maintenanceImg,
  "Air Conditioning": maintenanceImg,
  Appliances: electricalImg,
  "Painting & Carpentry": maintenanceImg,
  Painting: maintenanceImg,
  Carpentry: maintenanceImg,
  "Pest Control & Gardening": maintenanceImg,
  "Pest Control": maintenanceImg,
  Gardening: maintenanceImg,
  Handyman: maintenanceImg,
};

export const resolveServiceImage = (service) => {
  const raw =
    (service?.image && typeof service.image === "string" && service.image.trim()) ||
    (service?.coverImage && typeof service.coverImage === "string" && service.coverImage.trim()) ||
    "";

  if (!raw) {
    const catName = getCategoryName(service?.category);
    return categoryFallbackImages[catName] || maintenanceImg;
  }

  if (
    raw.startsWith("http://") ||
    raw.startsWith("https://") ||
    raw.startsWith("data:") ||
    raw.startsWith("blob:")
  ) {
    return raw;
  }

  if (raw.startsWith("/")) {
    return raw;
  }

  return `/${raw}`;
};

export const formatDate = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString();
};

export const formatMoney = (value) =>
  `LKR ${Number(value || 0).toLocaleString()}`;

export const fullName = (user) => {
  if (!user) return "Not assigned";

  return `${user.firstName || ""} ${user.lastName || ""}`.trim();
};

export const getUploadUrl = (path) => {
  if (!path) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("blob:") ||
    path.startsWith("data:")
  ) {
    return path;
  }
  const apiUrl =
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api";
  const baseUrl = apiUrl.replace(/\/api\/?$/, "");
  return `${baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
};

const KNOWN_CATEGORY_MAP = {
  "6acf055b5f060d04553aff9c": "Cleaning",
  "6af9d1904be9229d835e9ef6": "Air Conditioning",
  "6af9d1914be9229d835e9ef7": "Appliances",
  "6af9d1924be9229d835e9ef8": "Plumbing",
  "6af9d1934be9229d835e9ef9": "Electrical & Security",
  "6af9d1934be9229d835e9efa": "Painting & Carpentry",
  "6af9d1934be9229d835e9efb": "Pest Control & Gardening",
  "6af9d1944be9229d835e9efc": "Handyman",
  "6b002ff0c0c730efb786e314": "Automotive",
};

export const getCategoryName = (category) => {
  if (!category) return "General";
  if (typeof category === "object" && category.name) return category.name;
  const raw =
    typeof category === "object" && category._id
      ? String(category._id)
      : String(category).trim();
  if (KNOWN_CATEGORY_MAP[raw.toLowerCase()]) {
    return KNOWN_CATEGORY_MAP[raw.toLowerCase()];
  }
  if (typeof category === "string") {
    if (/^[0-9a-fA-F]{24}$/.test(category)) {
      return "General";
    }
    return category;
  }
  return "General";
};

export const normalizeInvoiceStatus = (status, legacyPaymentStatus) => {
  const s = String(status || legacyPaymentStatus || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

  if (s === "paid") return "Paid";
  if (s === "partiallypaid") return "Partially Paid";
  return "Unpaid";
};

export const normalizeInvoice = (invoice) => {
  if (!invoice) return null;

  const customer = invoice.customer || invoice.booking?.customer || null;
  const service = invoice.service || invoice.booking?.service || null;
  const quotation = invoice.quotation || invoice.booking?.quotation || null;
  const employee = invoice.employee || invoice.booking?.employee || null;

  const total = Number(invoice.total ?? invoice.totalAmount ?? 0);
  const discount = Number(invoice.discount || 0);
  const tax = Number(invoice.tax ?? invoice.taxAmount ?? 0);
  const subtotal = Number(
    invoice.subtotal !== undefined ? invoice.subtotal : total
  );
  const payments = Array.isArray(invoice.payments) ? invoice.payments : [];
  const paymentsSum = payments.reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );

  let status = normalizeInvoiceStatus(invoice.status, invoice.paymentStatus);

  const amountPaid =
    payments.length > 0
      ? paymentsSum
      : invoice.balance !== undefined
      ? Math.max(0, total - Number(invoice.balance))
      : status === "Paid"
      ? total
      : Number(invoice.amountPaid || 0);

  const balance =
    invoice.balance !== undefined
      ? Math.max(0, Number(invoice.balance))
      : status === "Paid" && payments.length === 0
      ? 0
      : Math.max(0, total - amountPaid);

  if (payments.length > 0) {
    if (balance === 0 && total > 0) {
      status = "Paid";
    } else if (amountPaid > 0 && balance > 0 && status === "Unpaid") {
      status = "Partially Paid";
    }
  }

  const items = (Array.isArray(invoice.items) ? invoice.items : []).map(
    (item) => {
      const qty = Number(item.qty || 1);
      const unitPrice =
        item.unitPrice !== undefined
          ? Number(item.unitPrice)
          : qty > 0
          ? Number(item.amount || 0) / qty
          : Number(item.amount || 0);

      return {
        description:
          item.description || service?.name || "Service Charge",
        qty,
        unitPrice,
        lineTotal: qty * unitPrice,
      };
    }
  );

  return {
    _id: invoice._id,
    invoiceNo: invoice.invoiceNo || invoice.invoiceNumber || "INV-PENDING",
    booking: invoice.booking || null,
    customer,
    service,
    employee,
    quotation,
    items,
    subtotal,
    discount,
    tax,
    total,
    amountPaid,
    balance,
    status,
    isPaid: status === "Paid",
    isPartiallyPaid: status === "Partially Paid",
    dueDate: invoice.dueDate || null,
    createdAt: invoice.createdAt || invoice.issueDate || null,
    payments,
    paymentMethod:
      invoice.paymentMethod ||
      (payments.length > 0 ? payments[payments.length - 1]?.method : "") ||
      "",
    paidAt:
      invoice.paidAt ||
      (status === "Paid" && payments.length > 0
        ? payments[payments.length - 1]?.date ||
          payments[payments.length - 1]?.createdAt
        : null),
  };
};
