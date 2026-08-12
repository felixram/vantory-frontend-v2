import { cn } from "@/lib/utils";
import type { StockStatus } from "@/types/stock";

const STATUS_STYLES: Record<StockStatus, string> = {
  OK: "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60",
  LOW: "bg-amber-500/10 text-amber-400 ring-amber-500/25",
  OUT_OF_STOCK: "bg-rose-500/10 text-rose-400 ring-rose-500/25",
};

const STATUS_LABELS: Record<StockStatus, string> = {
  OK: "In Stock",
  LOW: "Low",
  OUT_OF_STOCK: "Out of Stock",
};

export function StockStatusBadge({ status, className }: { status: StockStatus | string; className?: string }) {
  const style = STATUS_STYLES[status as StockStatus] ?? STATUS_STYLES.OK;
  const label = STATUS_LABELS[status as StockStatus] ?? status;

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
