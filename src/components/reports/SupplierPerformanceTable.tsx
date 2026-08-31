import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/dashboardHelpers";

export interface SupplierPerformanceRow {
  name: string;
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  completionRate: number;
  avgOrderValue: number;
}

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

function tierFor(rate: number): { label: string; text: string; ring: string; bg: string; bar: string } {
  if (rate >= 90) return { label: "Excellent", text: "text-emerald-400", ring: "ring-emerald-500/25", bg: "bg-emerald-500/10", bar: "bg-emerald-400" };
  if (rate >= 70) return { label: "Good", text: "text-amber-400", ring: "ring-amber-500/25", bg: "bg-amber-500/10", bar: "bg-amber-400" };
  return { label: "Needs Attention", text: "text-rose-400", ring: "ring-rose-500/25", bg: "bg-rose-500/10", bar: "bg-rose-400" };
}

export function SupplierPerformanceTable({ rows, currency }: { rows: SupplierPerformanceRow[]; currency?: string }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 py-16 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
          <Trophy className="h-6 w-6 text-zinc-600" />
        </div>
        <p className="text-sm font-medium text-zinc-400">No orders in this period</p>
        <p className="mt-1 text-xs text-zinc-600">Try a longer period, or check back later</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60">
              <th className={`w-[8%] pl-5 pr-3 ${HEAD_CELL}`}>#</th>
              <th className={`w-[26%] px-3 ${HEAD_CELL}`}>Supplier</th>
              <th className={`w-[12%] px-3 ${HEAD_CELL}`}>Orders</th>
              <th className={`w-[12%] px-3 ${HEAD_CELL}`}>Completed</th>
              <th className={`w-[12%] px-3 ${HEAD_CELL}`}>Cancelled</th>
              <th className={`w-[15%] px-3 ${HEAD_CELL}`}>Avg Value</th>
              <th className={`w-[15%] px-3 pr-5 ${HEAD_CELL}`}>Completion</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const tier = tierFor(row.completionRate);
              return (
                <tr key={row.name} className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30">
                  <td className={`pl-5 pr-3 font-mono text-xs text-zinc-600 ${CELL}`}>{index + 1}</td>
                  <td className={`px-3 ${CELL}`}>
                    <span className="block truncate font-medium text-white" title={row.name}>
                      {row.name}
                    </span>
                    <span
                      className={cn(
                        "mt-1 inline-flex items-center rounded-lg px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset",
                        tier.bg,
                        tier.text,
                        tier.ring
                      )}
                    >
                      {tier.label}
                    </span>
                  </td>
                  <td className={`px-3 font-mono text-xs tabular-nums text-zinc-300 ${CELL}`}>{row.totalOrders}</td>
                  <td className={`px-3 font-mono text-xs tabular-nums text-emerald-400 ${CELL}`}>{row.completedOrders}</td>
                  <td className={`px-3 font-mono text-xs tabular-nums text-rose-400 ${CELL}`}>{row.cancelledOrders}</td>
                  <td className={`px-3 font-mono text-xs tabular-nums text-zinc-400 ${CELL}`}>{formatCurrency(row.avgOrderValue, currency)}</td>
                  <td className={`px-3 pr-5 ${CELL}`}>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-full min-w-[50px] overflow-hidden rounded-full bg-zinc-800">
                        <div className={cn("h-full rounded-full", tier.bar)} style={{ width: `${Math.min(100, row.completionRate)}%` }} />
                      </div>
                      <span className={cn("w-11 flex-shrink-0 text-right font-mono text-xs font-medium tabular-nums", tier.text)}>
                        {row.completionRate.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
