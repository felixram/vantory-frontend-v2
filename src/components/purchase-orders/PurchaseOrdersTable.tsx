import { ClipboardList } from "lucide-react";
import { PurchaseOrderStatusBadge } from "./PurchaseOrderStatusBadge";
import { PurchaseOrderRowActions } from "./PurchaseOrderRowActions";
import type { PurchaseOrderListItem } from "@/types/purchaseOrder";

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function PurchaseOrdersTable({ purchaseOrders }: { purchaseOrders: PurchaseOrderListItem[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60">
              <th className={`w-[16%] pl-5 pr-3 ${HEAD_CELL}`}>PO Number</th>
              <th className={`w-[14%] px-3 ${HEAD_CELL}`}>Status</th>
              <th className={`w-[18%] px-3 ${HEAD_CELL}`}>Supplier</th>
              <th className={`w-[18%] px-3 ${HEAD_CELL}`}>Location</th>
              <th className={`w-[10%] px-3 ${HEAD_CELL}`}>Items</th>
              <th className={`w-[12%] px-3 ${HEAD_CELL}`}>Total</th>
              <th className={`w-[12%] px-3 ${HEAD_CELL}`}>Created</th>
              <th className="w-12 pl-3 pr-3 sm:pr-5" />
            </tr>
          </thead>
          <tbody>
            {purchaseOrders.map((po) => (
              <tr
                key={po.id}
                className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
              >
                <td className={`pl-5 pr-3 ${CELL}`}>
                  <span className="block truncate font-medium text-white" title={po.po_number}>
                    {po.po_number}
                  </span>
                </td>
                <td className={`px-3 ${CELL}`}>
                  <PurchaseOrderStatusBadge status={po.status} />
                </td>
                <td className={`px-3 text-zinc-400 ${CELL}`}>
                  <span className="block truncate" title={po.supplier?.name}>
                    {po.supplier?.name ?? "—"}
                  </span>
                </td>
                <td className={`px-3 text-zinc-400 ${CELL}`}>
                  <span className="block truncate" title={po.destinationLocation?.name}>
                    {po.destinationLocation?.name ?? "—"}
                  </span>
                </td>
                <td className={`px-3 tabular-nums text-zinc-400 ${CELL}`}>{po.itemsCount}</td>
                <td className={`px-3 tabular-nums text-zinc-300 ${CELL}`}>{formatCurrency(po.total)}</td>
                <td className={`px-3 text-zinc-400 ${CELL}`}>{formatDate(po.createdAt)}</td>
                <td className="py-2 pl-3 pr-3 sm:pr-5">
                  <PurchaseOrderRowActions purchaseOrder={po} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PurchaseOrdersEmptyState({ search }: { search?: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <ClipboardList className="h-6 w-6 text-zinc-600" />
      </div>
      {search ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No purchase orders found matching &quot;{search}&quot;</p>
          <p className="mt-1 text-xs text-zinc-600">Try adjusting your search terms</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No purchase orders yet</p>
          <p className="mt-1 text-xs text-zinc-600">Create your first purchase order to get started</p>
        </>
      )}
    </div>
  );
}
