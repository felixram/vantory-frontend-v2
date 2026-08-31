import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/formatMoney";

interface PurchaseOrderTotalsSummaryProps {
  subtotal: number;
  /** Omit entirely on the Create page — tax isn't resolvable client-side until the PO exists (product/category/location tax-rate lookups happen server-side in getById). */
  tax?: number | null;
  taxLabel?: string;
  total: number;
  /** ISO 4217 code (null = tenant default / USD). */
  currency?: string | null;
  className?: string;
}

export function PurchaseOrderTotalsSummary({
  subtotal,
  tax,
  taxLabel = "Tax",
  total,
  currency,
  className,
}: PurchaseOrderTotalsSummaryProps) {
  return (
    <div className={cn("space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4", className)}>
      <Row label="Subtotal" value={subtotal} currency={currency} />
      {tax != null && <Row label={taxLabel} value={tax} currency={currency} />}
      <div className="h-px bg-zinc-800" />
      <Row label="Total" value={total} currency={currency} emphasized />
    </div>
  );
}

function Row({
  label,
  value,
  currency,
  emphasized,
}: {
  label: string;
  value: number;
  currency?: string | null;
  emphasized?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={cn("text-sm", emphasized ? "font-medium text-white" : "text-zinc-400")}>{label}</span>
      <span
        className={cn(
          "tabular-nums",
          emphasized ? "text-base font-semibold text-white" : "text-sm text-zinc-300"
        )}
      >
        {formatMoney(value, currency)}
      </span>
    </div>
  );
}
