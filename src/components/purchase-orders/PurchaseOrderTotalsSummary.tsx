import { cn } from "@/lib/utils";

interface PurchaseOrderTotalsSummaryProps {
  subtotal: number;
  /** Omit entirely on the Create page — tax isn't resolvable client-side until the PO exists (product/category/location tax-rate lookups happen server-side in getById). */
  tax?: number | null;
  taxLabel?: string;
  total: number;
  className?: string;
}

export function PurchaseOrderTotalsSummary({
  subtotal,
  tax,
  taxLabel = "Tax",
  total,
  className,
}: PurchaseOrderTotalsSummaryProps) {
  return (
    <div className={cn("space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4", className)}>
      <Row label="Subtotal" value={subtotal} />
      {tax != null && <Row label={taxLabel} value={tax} />}
      <div className="h-px bg-zinc-800" />
      <Row label="Total" value={total} emphasized />
    </div>
  );
}

function Row({ label, value, emphasized }: { label: string; value: number; emphasized?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={cn("text-sm", emphasized ? "font-medium text-white" : "text-zinc-400")}>{label}</span>
      <span
        className={cn(
          "tabular-nums",
          emphasized ? "text-base font-semibold text-white" : "text-sm text-zinc-300"
        )}
      >
        {formatCurrency(value)}
      </span>
    </div>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}
