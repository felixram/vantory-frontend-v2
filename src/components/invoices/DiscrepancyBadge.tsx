import { memo } from "react";
import { AlertTriangle, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";

interface DiscrepancyBadgeProps {
  type: "qty" | "price";
  amount?: number | null;
}

export const DiscrepancyBadge = memo(function DiscrepancyBadge({
  type,
  amount,
}: DiscrepancyBadgeProps) {
  const isQty = type === "qty";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border",
        isQty
          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
          : "bg-rose-500/10 text-rose-400 border-rose-500/20"
      )}
    >
      {isQty ? (
        <AlertTriangle className="h-2.5 w-2.5" />
      ) : (
        <DollarSign className="h-2.5 w-2.5" />
      )}
      {isQty ? "qty" : "price"}
      {amount != null && (
        <span className="ml-0.5">
          {amount > 0 ? "+" : "−"}
          {type === "price" ? `$${Math.abs(amount).toFixed(2)}` : Math.abs(amount)}
        </span>
      )}
    </span>
  );
});
