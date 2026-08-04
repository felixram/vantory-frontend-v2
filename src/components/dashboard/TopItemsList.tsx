import { Package, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TopItem } from "@/hooks/useDashboard";

const statusConfig = {
  in_stock: { label: "In Stock", className: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20", dotColor: "bg-cyan-400" },
  low_stock: { label: "Low", className: "bg-amber-500/10 text-amber-400 border-amber-500/20", dotColor: "bg-amber-400" },
  critical: { label: "Critical", className: "bg-rose-500/10 text-rose-400 border-rose-500/20", dotColor: "bg-rose-400" },
  out_of_stock: { label: "Out", className: "bg-rose-500/10 text-rose-400 border-rose-500/20", dotColor: "bg-rose-400" },
} as const;

export function TopItemsList({ items }: { items: TopItem[] }) {
  if (items.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
            <TrendingUp className="h-6 w-6 text-zinc-600" />
          </div>
          <p className="text-sm font-medium text-zinc-500">No items found</p>
          <p className="mt-1 text-xs text-zinc-600">Add purchase orders to see top items</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {items.map((item, index) => {
        const status = statusConfig[item.stockStatus];
        return (
          <div
            key={item.productId}
            style={{ animationDelay: `${index * 60}ms` }}
            className="group flex items-center gap-4 rounded-lg px-3 py-3 transition-colors duration-150 hover:bg-zinc-800/40 md:animate-in md:fade-in md:slide-in-from-left-2 md:fill-mode-both"
          >
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-zinc-800/80 font-mono text-sm font-bold text-zinc-500 transition-colors group-hover:bg-cyan-500/10 group-hover:text-cyan-400">
              {index + 1}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-white">{item.productName}</p>
              <div className="mt-0.5 flex items-center gap-2">
                <Package className="h-3 w-3 text-zinc-600" />
                <span className="font-mono text-xs text-zinc-500">
                  {item.orderCount.toLocaleString()} ordered
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className={cn("h-1.5 w-1.5 rounded-full", status.dotColor)} />
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                  status.className
                )}
              >
                {status.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
