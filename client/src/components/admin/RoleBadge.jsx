const styles = {
  customer: "bg-blue-100 text-blue-700",
  employee: "bg-violet-100 text-violet-700",
  admin: "bg-slate-800 text-white",
};

const RoleBadge = ({ role }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
      styles[role] || "bg-slate-100 text-slate-600"
    }`}
  >
    {role}
  </span>
);

export default RoleBadge;