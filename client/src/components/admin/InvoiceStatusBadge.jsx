import { INVOICE_STATUS, isOverdue } from "../../utils/adminHelpers";

const InvoiceStatusBadge = ({ invoice }) => {
  const overdue = isOverdue(invoice);
  const cls = overdue
    ? "bg-red-100 text-red-700"
    : INVOICE_STATUS[invoice.status] || "bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}
    >
      {overdue ? "Overdue" : invoice.status}
    </span>
  );
};

export default InvoiceStatusBadge;