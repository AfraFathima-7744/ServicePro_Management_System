import { QUOTE_STATUS } from "../../utils/adminHelpers";

const QuoteStatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
      QUOTE_STATUS[status] || "bg-slate-100 text-slate-600"
    }`}
  >
    {status}
  </span>
);

export default QuoteStatusBadge;