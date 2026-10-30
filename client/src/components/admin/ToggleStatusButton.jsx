import { Power } from "lucide-react";

const ToggleStatusButton = ({ active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
      active
        ? "bg-red-600 hover:bg-red-700 focus:ring-red-500"
        : "bg-green-600 hover:bg-green-700 focus:ring-green-500"
    }`}
  >
    <Power className="h-3.5 w-3.5" />
    {active ? "Deactivate" : "Activate"}
  </button>
);

export default ToggleStatusButton;