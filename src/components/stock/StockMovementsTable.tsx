import { History } from "lucide-react";
import type { StockMovementEntry } from "@/types/stock";

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  ADJUSTMENT: "Adjustment",
  TRANSFER_IN: "Transfer In",
  TRANSFER_OUT: "Transfer Out",
  PO_RECEIVE: "PO Receive",
  COUNT_ADJUSTMENT: "Count Adjustment",
  INITIAL: "Initial",
};

const MOVEMENT_TYPE_STYLES: Record<string, string> = {
  ADJUSTMENT: "bg-zinc-800/60 text-zinc-300 ring-zinc-700/60",
  TRANSFER_IN: "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25",
  TRANSFER_OUT: "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25",
  PO_RECEIVE: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/25",
  COUNT_ADJUSTMENT: "bg-amber-500/10 text-amber-400 ring-amber-500/25",
  INITIAL: "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60",
};

function formatDateTime(value: string | Date) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function MovementTypeBadge({ movementType }: { movementType: string | null }) {
  // Rows created before this session's backend fix have movement_type ===
  // null (the column is new — historical data predates it). Render a plain
  // fallback rather than assuming a type is always present.
  if (!movementType) {
    return <span className="text-xs text-zinc-600">—</span>;
  }
  const style = MOVEMENT_TYPE_STYLES[movementType] ?? "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60";
  const label = MOVEMENT_TYPE_LABELS[movementType] ?? movementType;
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}>
      {label}
    </span>
  );
}

function ChangeQty({ value }: { value: number }) {
  const isPositive = value > 0;
  const isNegative = value < 0;
  return (
    <span
      className={`tabular-nums font-medium ${
        isPositive ? "text-emerald-400" : isNegative ? "text-rose-400" : "text-zinc-400"
      }`}
    >
      {isPositive ? "+" : ""}
      {value}
    </span>
  );
}

export function StockMovementsTable({ movements }: { movements: StockMovementEntry[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60">
              <th className={`w-[14%] pl-5 pr-3 ${HEAD_CELL}`}>Date</th>
              <th className={`w-[22%] px-3 ${HEAD_CELL}`}>Product</th>
              <th className={`w-[15%] px-3 ${HEAD_CELL}`}>Location</th>
              <th className={`w-[13%] px-3 ${HEAD_CELL}`}>Type</th>
              <th className={`w-[10%] px-3 ${HEAD_CELL}`}>Change</th>
              <th className={`w-[16%] px-3 ${HEAD_CELL}`}>Reason</th>
              <th className={`w-[10%] px-3 pr-5 ${HEAD_CELL}`}>User</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((movement) => (
              <tr
                key={movement.id}
                className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
              >
                <td className={`pl-5 pr-3 text-zinc-400 ${CELL}`}>{formatDateTime(movement.createdAt)}</td>
                <td className={`px-3 ${CELL}`}>
                  <span className="block truncate font-medium text-white" title={movement.products?.name ?? undefined}>
                    {movement.products?.name ?? "—"}
                  </span>
                  {movement.products?.sku && (
                    <span className="block truncate text-[11px] text-zinc-600">{movement.products.sku}</span>
                  )}
                </td>
                <td className={`px-3 text-zinc-400 ${CELL}`}>
                  <span className="block truncate" title={movement.location?.name ?? undefined}>
                    {movement.location?.name ?? "—"}
                  </span>
                </td>
                <td className={`px-3 ${CELL}`}>
                  <MovementTypeBadge movementType={movement.movement_type} />
                </td>
                <td className={`px-3 ${CELL}`}>
                  <ChangeQty value={movement.change_qty} />
                </td>
                <td className={`px-3 text-zinc-400 ${CELL}`}>
                  <span className="block truncate" title={movement.reason ?? undefined}>
                    {movement.reason || "—"}
                  </span>
                </td>
                <td className={`px-3 pr-5 text-zinc-400 ${CELL}`}>
                  <span className="block truncate" title={movement.user?.name ?? undefined}>
                    {movement.user?.name ?? "—"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StockMovementsEmptyState({ isFiltered }: { isFiltered: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <History className="h-6 w-6 text-zinc-600" />
      </div>
      {isFiltered ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No movements match these filters</p>
          <p className="mt-1 text-xs text-zinc-600">Try a different product or location</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No stock movements yet</p>
          <p className="mt-1 text-xs text-zinc-600">Movements appear here as stock is adjusted, transferred, or received</p>
        </>
      )}
    </div>
  );
}
