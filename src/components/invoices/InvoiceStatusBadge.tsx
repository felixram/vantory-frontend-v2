import { memo } from "react";
import {
  Clock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STATUS_STYLES,
  STATUS_LABELS,
  type InvoiceStatus,
} from "@/lib/constants/invoiceStatus";

const STATUS_ICONS: Record<InvoiceStatus, React.ComponentType<{ className?: string }>> = {
  PENDING: Clock,
  PROCESSING: Loader2,
  EXTRACTED: Eye,
  MATCHED: CheckCircle2,
  REVIEW: AlertCircle,
  CONFIRMED: CheckCircle2,
  APPLIED: CheckCircle2,
  FAILED: XCircle,
  REJECTED: XCircle,
};

interface InvoiceStatusBadgeProps {
  status: string;
  className?: string;
}

export const InvoiceStatusBadge = memo(function InvoiceStatusBadge({
  status,
  className,
}: InvoiceStatusBadgeProps) {
  const statusStyle = STATUS_STYLES[status as InvoiceStatus];
  const StatusIcon = STATUS_ICONS[status as InvoiceStatus];
  const label = STATUS_LABELS[status as InvoiceStatus];

  if (!statusStyle || !StatusIcon) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border transition-all duration-200 shadow-sm",
        statusStyle.bg,
        statusStyle.text,
        statusStyle.border,
        statusStyle.glow,
        className
      )}
    >
      <StatusIcon
        className={cn("h-3 w-3", status === "PROCESSING" && "animate-spin")}
      />
      {label}
    </span>
  );
});
