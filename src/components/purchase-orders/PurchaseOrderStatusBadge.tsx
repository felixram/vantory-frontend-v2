import { cn } from "@/lib/utils";
import type { PurchaseOrderStatus } from "@/types/purchaseOrder";

const STATUS_STYLES: Record<PurchaseOrderStatus, string> = {
  DRAFT: "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60",
  PENDING_APPROVAL: "bg-amber-500/10 text-amber-400 ring-amber-500/25",
  APPROVED: "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25",
  ORDERED: "bg-indigo-500/10 text-indigo-400 ring-indigo-500/25",
  PARTIALLY_RECEIVED: "bg-orange-500/10 text-orange-400 ring-orange-500/25",
  RECEIVED: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/25",
  REJECTED: "bg-rose-500/10 text-rose-400 ring-rose-500/25",
  CANCELLED: "bg-zinc-800/60 text-zinc-500 ring-zinc-700/60 line-through decoration-zinc-600",
};

const STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending Approval",
  APPROVED: "Approved",
  ORDERED: "Ordered",
  PARTIALLY_RECEIVED: "Partially Received",
  RECEIVED: "Received",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export function PurchaseOrderStatusBadge({
  status,
  className,
}: {
  status: PurchaseOrderStatus | string;
  className?: string;
}) {
  const style = STATUS_STYLES[status as PurchaseOrderStatus] ?? STATUS_STYLES.DRAFT;
  const label = STATUS_LABELS[status as PurchaseOrderStatus] ?? status;

  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        style,
        className
      )}
    >
      {label}
    </span>
  );
}
