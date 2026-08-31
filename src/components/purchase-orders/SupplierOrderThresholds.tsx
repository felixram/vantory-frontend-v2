import { AlertTriangle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/formatMoney";

interface SupplierOrderThresholdsProps {
  subtotal: number;
  minimumOrderAmount: number | null;
  freeShippingMinimum: number | null;
  shippingFee: number | null;
  /** ISO 4217 code (null = tenant default / USD). */
  currency?: string | null;
  className?: string;
}

/**
 * Informational only — never blocks Create/Submit. The real enforcement of
 * a supplier's minimum-order/free-shipping policy happens with the
 * supplier outside this system; we just surface it against the current
 * subtotal so the user can decide whether to add more before ordering.
 */
export function SupplierOrderThresholds({
  subtotal,
  minimumOrderAmount,
  freeShippingMinimum,
  shippingFee,
  currency,
  className,
}: SupplierOrderThresholdsProps) {
  if (minimumOrderAmount == null && freeShippingMinimum == null) return null;
  const formatCurrency = (value: number) => formatMoney(value, currency);

  return (
    <div className={cn("space-y-1.5 text-xs", className)}>
      {minimumOrderAmount != null && (
        <ThresholdLine
          met={subtotal >= minimumOrderAmount}
          metLabel="Meets minimum order"
          gapLabel={`Add ${formatCurrency(minimumOrderAmount - subtotal)} more to meet the ${formatCurrency(minimumOrderAmount)} minimum order`}
        />
      )}
      {freeShippingMinimum != null && (
        <ThresholdLine
          met={subtotal >= freeShippingMinimum}
          metLabel="Free shipping applies"
          gapLabel={`Add ${formatCurrency(freeShippingMinimum - subtotal)} more for free shipping${
            shippingFee != null ? ` (otherwise ${formatCurrency(shippingFee)} fee)` : ""
          }`}
        />
      )}
    </div>
  );
}

function ThresholdLine({ met, metLabel, gapLabel }: { met: boolean; metLabel: string; gapLabel: string }) {
  return (
    <div className={cn("flex items-start gap-1.5", met ? "text-emerald-400" : "text-amber-400")}>
      {met ? (
        <CheckCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
      ) : (
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
      )}
      <span>{met ? metLabel : gapLabel}</span>
    </div>
  );
}
