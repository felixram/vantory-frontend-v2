import { formatCurrency } from "@/lib/dashboardHelpers";

export interface ValuationBreakdownRow {
  id: string;
  name: string;
  countLabel: string;
  totalValue: number;
  percentage: number;
}

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

export function ValuationBreakdownTable({ rows, nameHeader, currency }: { rows: ValuationBreakdownRow[]; nameHeader: string; currency?: string }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 py-16 text-center">
        <p className="text-sm font-medium text-zinc-400">No valuation data</p>
        <p className="mt-1 text-xs text-zinc-600">Add stock with a cost price to see a breakdown here</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60">
              <th className={`w-[34%] pl-5 pr-3 ${HEAD_CELL}`}>{nameHeader}</th>
              <th className={`w-[18%] px-3 ${HEAD_CELL}`}>Items</th>
              <th className={`w-[18%] px-3 ${HEAD_CELL}`}>Value</th>
              <th className={`w-[30%] px-3 pr-5 ${HEAD_CELL}`}>Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30">
                <td className={`pl-5 pr-3 ${CELL}`}>
                  <span className="block truncate font-medium text-white" title={row.name}>
                    {row.name}
                  </span>
                </td>
                <td className={`px-3 text-xs text-zinc-400 ${CELL}`}>{row.countLabel}</td>
                <td className={`px-3 font-mono text-xs font-medium tabular-nums text-emerald-400 ${CELL}`}>{formatCurrency(row.totalValue, currency)}</td>
                <td className={`px-3 pr-5 ${CELL}`}>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-full min-w-[60px] overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                        style={{ width: `${Math.min(100, row.percentage)}%` }}
                      />
                    </div>
                    <span className="w-11 flex-shrink-0 text-right font-mono text-xs tabular-nums text-zinc-500">
                      {row.percentage.toFixed(1)}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
