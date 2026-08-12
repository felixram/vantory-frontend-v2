"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useStockMovements } from "@/hooks/useStockMovements";
import { cn } from "@/lib/utils";

interface StockMovementsPanelProps {
  productId: string | null;
  locationId: string | null;
}

const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  ADJUSTMENT: "Adjustment",
  TRANSFER_IN: "Transfer In",
  TRANSFER_OUT: "Transfer Out",
  PO_RECEIVE: "PO Receive",
  COUNT_ADJUSTMENT: "Count Adjustment",
  INITIAL: "Initial",
};

function movementLabel(movementType: string | null, reason: string | null) {
  if (movementType) return MOVEMENT_TYPE_LABELS[movementType] ?? movementType;
  return reason || "—";
}

const PANEL_SHELL =
  "relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5";
const PANEL_TOP_LINE = "absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent";

/**
 * Embedded recent-movements list on the Stock detail page, built on the
 * shared useStockMovements query (same hook the global ledger page uses —
 * a real filtered query, not v1's fetch-everything-then-discard hack).
 * stockMovement.getAll is gated server-side to elevated roles (ADMIN/
 * MANAGER), matching the Product detail page's existing isElevated-gating
 * pattern for admin-only sections — this panel shows a plain notice for
 * non-elevated viewers instead of firing a query that will 403.
 */
export function StockMovementsPanel({ productId, locationId }: StockMovementsPanelProps) {
  const { isElevated } = useAuth();
  const canQuery = isElevated && !!productId && !!locationId;

  const { movements, total, isLoading } = useStockMovements({
    product_id: productId ?? undefined,
    location_id: locationId ?? undefined,
    limit: 10,
    enabled: canQuery,
  });

  if (!isElevated) {
    return (
      <div className={PANEL_SHELL}>
        <div className={PANEL_TOP_LINE} />
        <p className="text-sm text-zinc-500">Recent movements are visible to Managers and Admins.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={PANEL_SHELL}>
        <div className={PANEL_TOP_LINE} />
        <p className="text-sm text-zinc-500">Loading movements…</p>
      </div>
    );
  }

  if (movements.length === 0) {
    return (
      <div className={PANEL_SHELL}>
        <div className={PANEL_TOP_LINE} />
        <p className="text-sm text-zinc-500">No movements recorded yet.</p>
      </div>
    );
  }

  const viewAllHref =
    productId && locationId
      ? `/stock-movements?product_id=${encodeURIComponent(productId)}&location_id=${encodeURIComponent(locationId)}`
      : "/stock-movements";

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-zinc-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/60 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Type / Reason</th>
              <th className="px-4 py-2.5">Change</th>
              <th className="px-4 py-2.5">User</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {movements.map((movement) => {
              const isPositive = movement.change_qty > 0;
              return (
                <tr key={movement.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-zinc-500">
                    {new Date(movement.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-zinc-300">
                    {movementLabel(movement.movement_type, movement.reason)}
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-4 py-2.5 font-mono tabular-nums",
                      isPositive ? "text-emerald-400" : "text-rose-400"
                    )}
                  >
                    {isPositive ? "+" : ""}
                    {movement.change_qty}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-zinc-300">{movement.user?.name ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {total > 10 && (
        <Link href={viewAllHref} className="inline-block text-sm text-cyan-400 hover:underline">
          View all in Stock Movements
        </Link>
      )}
    </div>
  );
}
