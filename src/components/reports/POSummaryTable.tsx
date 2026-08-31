import { ClipboardList } from "lucide-react";
import { formatCurrency } from "@/lib/dashboardHelpers";
import { PurchaseOrderStatusBadge } from "@/components/purchase-orders/PurchaseOrderStatusBadge";

export interface POSummaryRow {
  supplierName: string;
  status: string;
  orderCount: number;
  totalValue: number;
}

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

export function POSummaryTable({ rows, currency }: { rows: POSummaryRow[]; currency?: string }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 py-16 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
          <ClipboardList className="h-6 w-6 text-zinc-600" />
        </div>
        <p className="text-sm font-medium text-zinc-400">No purchase orders match these filters</p>
        <p className="mt-1 text-xs text-zinc-600">Try a different status, supplier, or location</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60">
              <th className={`w-[35%] pl-5 pr-3 ${HEAD_CELL}`}>Supplier</th>
              <th className={`w-[25%] px-3 ${HEAD_CELL}`}>Status</th>
              <th className={`w-[20%] px-3 ${HEAD_CELL}`}>Orders</th>
              <th className={`w-[20%] px-3 pr-5 ${HEAD_CELL}`}>Value</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={`${row.supplierName}-${row.status}-${index}`}
                className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
              >
                <td className={`truncate pl-5 pr-3 font-medium text-white ${CELL}`} title={row.supplierName}>
                  {row.supplierName}
                </td>
                <td className={`px-3 ${CELL}`}>
                  <PurchaseOrderStatusBadge status={row.status} />
                </td>
                <td className={`px-3 font-mono text-xs tabular-nums text-zinc-300 ${CELL}`}>{row.orderCount}</td>
                <td className={`px-3 pr-5 font-mono text-xs tabular-nums text-zinc-300 ${CELL}`}>{formatCurrency(row.totalValue, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
