import { AlertTriangle, AlertCircle, CheckCircle2 } from "lucide-react";
import type { DashboardAlert } from "@/hooks/useDashboard";

const MAX_VISIBLE_ALERTS = 5;

function formatMessage(alert: DashboardAlert) {
  const unit = alert.unitName || "units";
  return `${alert.productName} has only ${alert.qty} ${unit} left`;
}

export function AlertsSection({ critical, warning }: { critical: DashboardAlert[]; warning: DashboardAlert[] }) {
  const total = critical.length + warning.length;

  if (total === 0) {
    return (
      <div className="flex h-48 items-center justify-center">
        <div className="text-center">
          <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-cyan-500/5">
            <CheckCircle2 className="h-7 w-7 text-cyan-400" />
          </div>
          <p className="text-sm font-medium text-zinc-400">All systems operational</p>
          <p className="mt-1 text-xs text-zinc-600">No alerts at this time</p>
        </div>
      </div>
    );
  }

  const visibleCritical = critical.slice(0, MAX_VISIBLE_ALERTS);
  const visibleWarning = warning.slice(0, MAX_VISIBLE_ALERTS - visibleCritical.length);
  const hasMore = total > MAX_VISIBLE_ALERTS;

  return (
    <div className="space-y-2">
      {visibleCritical.map((alert, index) => (
        <div
          key={`critical-${index}`}
          style={{ animationDelay: `${index * 60}ms` }}
          className="flex gap-3 rounded-lg border border-rose-500/20 bg-gradient-to-r from-rose-500/[0.08] to-transparent p-3 transition-colors duration-150 hover:border-rose-500/30 md:animate-in md:fade-in md:slide-in-from-right-2 md:fill-mode-both"
        >
          <div className="relative flex-shrink-0">
            <div
              className="absolute inset-0 hidden rounded-full bg-rose-500/30 md:block md:animate-ping"
              style={{ animationDuration: "2s" }}
            />
            <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/20">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
            </div>
          </div>
          <div className="min-w-0 flex-1 py-0.5">
            <span className="mb-1 inline-block rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-400">
              Critical
            </span>
            <p className="truncate text-sm text-zinc-300">{formatMessage(alert)}</p>
          </div>
        </div>
      ))}

      {visibleWarning.map((alert, index) => (
        <div
          key={`warning-${index}`}
          style={{ animationDelay: `${(visibleCritical.length + index) * 60}ms` }}
          className="flex gap-3 rounded-lg border border-amber-500/20 bg-gradient-to-r from-amber-500/[0.06] to-transparent p-3 transition-colors duration-150 hover:border-amber-500/30 md:animate-in md:fade-in md:slide-in-from-right-2 md:fill-mode-both"
        >
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-amber-500/15">
            <AlertCircle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="min-w-0 flex-1 py-0.5">
            <span className="mb-1 inline-block rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Low Stock
            </span>
            <p className="truncate text-sm text-zinc-400">{formatMessage(alert)}</p>
          </div>
        </div>
      ))}

      {hasMore && (
        <p className="pt-1 text-center text-xs text-zinc-600">
          +{total - MAX_VISIBLE_ALERTS} more alert{total - MAX_VISIBLE_ALERTS !== 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
