import { X } from "lucide-react";
import { skillKey } from "../../utils/adminHelpers";

const SkillPicker = ({ value = [], onChange, options = [], placeholder = "Add a skill" }) => {
  const available = options.filter((o) => !value.some((s) => skillKey(s) === skillKey(o)));

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {value.length === 0 && <span className="text-xs text-slate-400">None selected</span>}
        {value.map((s) => (
          <span
            key={s}
            className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700"
          >
            {s}
            <button
              type="button"
              aria-label={`Remove ${s}`}
              onClick={() => onChange(value.filter((x) => x !== s))}
              className="rounded-full p-0.5 hover:bg-blue-200"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      {available.length > 0 && (
        <select
          value=""
          onChange={(e) => e.target.value && onChange([...value, e.target.value])}
          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        >
          <option value="">{placeholder}</option>
          {available.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};

export default SkillPicker;