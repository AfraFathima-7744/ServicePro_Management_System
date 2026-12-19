import GradientCard from "./GradientCard";

const StatCard = ({ label, value }) => (
  <GradientCard>
    <div className="p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  </GradientCard>
);

export default StatCard;