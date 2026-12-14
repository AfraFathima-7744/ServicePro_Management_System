import { formatMoney } from "../../utils/format";

const QuotationItemsTable = ({
  items = [],
  discountPercent = 0,
  taxPercent = 0,
  discountAmount = 0,
  taxAmount = 0,
  fallbackDescription = "Service Item",
}) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-slate-100 dark:border-slate-800">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60">
            <tr>
              <th className="px-4 py-2.5 text-left font-semibold text-slate-600 dark:text-slate-400">
                Description
              </th>
              <th className="px-4 py-2.5 text-center font-semibold text-slate-600 dark:text-slate-400">
                Qty
              </th>
              <th className="px-4 py-2.5 text-right font-semibold text-slate-600 dark:text-slate-400">
                Unit Price
              </th>
              <th className="px-4 py-2.5 text-right font-semibold text-slate-600 dark:text-slate-400">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr
                key={idx}
                className="border-t border-slate-100 dark:border-slate-800"
              >
                <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                  {item.description || fallbackDescription}
                </td>
                <td className="px-4 py-2.5 text-center text-slate-600 dark:text-slate-400">
                  {item.qty || 1}
                </td>
                <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-400">
                  {formatMoney(item.unitPrice)}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold text-slate-700 dark:text-slate-300">
                  {formatMoney((item.qty || 1) * (item.unitPrice || 0))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(discountPercent > 0 || taxPercent > 0) && (
        <div className="border-t border-slate-100 px-4 py-2.5 text-xs space-y-1 dark:border-slate-800">
          {discountPercent > 0 && (
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Discount ({discountPercent}%)</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                -{formatMoney(discountAmount)}
              </span>
            </div>
          )}
          {taxPercent > 0 && (
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Tax ({taxPercent}%)</span>
              <span>{formatMoney(taxAmount)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuotationItemsTable;
