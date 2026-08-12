import { AlertTriangle } from "lucide-react";
import type { RouterOutputs } from "@/lib/trpc";
import { cn } from "@/lib/utils";

export type LowStockReportItem = RouterOutputs["report"]["lowStockReport"]["items"][number];

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

function baseUnitName(item: LowStockReportItem): string | null {
  return item.product?.unitConversions?.find((u) => u.is_base_unit)?.unit_name ?? null;
}

function formatQty(value: number | null, unitName: string | null): string {
  if (value == null) return "—";
  return unitName ? `${value} ${unitName}` : String(value);
}

function SeverityBadge({ severity }: { severity: string }) {
  const isCritical = severity === "critical";
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        isCritical
          ? "bg-rose-500/10 text-rose-400 ring-rose-500/25"
          : "bg-amber-500/10 text-amber-400 ring-amber-500/25"
      )}
    >
      {isCritical ? "Critical" : "Warning"}
    </span>
  );
}

export function LowStockReportTable({ items }: { items: LowStockReportItem[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60">
              <th className={`w-[26%] pl-5 pr-3 ${HEAD_CELL}`}>Product</th>
              <th className={`w-[18%] px-3 ${HEAD_CELL}`}>Location</th>
              <th className={`w-[14%] px-3 ${HEAD_CELL}`}>Current Qty</th>
              <th className={`w-[14%] px-3 ${HEAD_CELL}`}>Minimum</th>
              <th className={`w-[14%] px-3 ${HEAD_CELL}`}>Shortage</th>
              <th className={`w-[14%] px-3 pr-5 ${HEAD_CELL}`}>Severity</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const unitName = baseUnitName(item);
              return (
                <tr
                  key={item.id}
                  className={cn(
                    "border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30",
                    item.severity === "critical" && "bg-rose-500/[0.03]"
                  )}
                >
                  <td className={`pl-5 pr-3 ${CELL}`}>
                    <span className="block truncate font-medium text-white" title={item.product?.name ?? undefined}>
                      {item.product?.name ?? "Unknown product"}
                    </span>
                    {item.product?.sku && (
                      <span className="block truncate font-mono text-[11px] text-zinc-600">{item.product.sku}</span>
                    )}
                  </td>
                  <td className={`px-3 text-zinc-400 ${CELL}`}>
                    <span className="block truncate" title={item.location?.name ?? undefined}>
                      {item.location?.name ?? "—"}
                    </span>
                  </td>
                  <td className={`px-3 font-mono text-xs tabular-nums text-zinc-300 ${CELL}`}>
                    {formatQty(item.qty, unitName)}
                  </td>
                  <td className={`px-3 font-mono text-xs tabular-nums text-zinc-400 ${CELL}`}>
                    {formatQty(item.minimumStockLevel, unitName)}
                  </td>
                  <td className={`px-3 font-mono text-xs font-medium tabular-nums ${CELL} ${item.severity === "critical" ? "text-rose-400" : "text-amber-400"}`}>
                    {formatQty(item.shortage, unitName)}
                  </td>
                  <td className={`px-3 pr-5 ${CELL}`}>
                    <SeverityBadge severity={item.severity} />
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

export function LowStockReportEmptyState({ isFiltered }: { isFiltered: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <AlertTriangle className="h-6 w-6 text-zinc-600" />
      </div>
      {isFiltered ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No low stock alerts for this location</p>
          <p className="mt-1 text-xs text-zinc-600">Try a different location, or check back later</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">Nothing is low on stock</p>
          <p className="mt-1 text-xs text-zinc-600">Every item is at or above its minimum stock level</p>
        </>
      )}
    </div>
  );
}
