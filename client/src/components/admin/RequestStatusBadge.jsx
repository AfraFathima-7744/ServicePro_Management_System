import { REQUEST_STATUS } from "../../utils/adminHelpers";

const RequestStatusBadge = ({ status }) => {
  const meta = REQUEST_STATUS[status] || {
    label: status,
    cls: "bg-slate-100 text-slate-600",
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${meta.cls}`}
    >
      {meta.label}
    </span>
  );
};

export default RequestStatusBadge;