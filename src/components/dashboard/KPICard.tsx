import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  change?: {
    value: number;
    label: string;
    isPositive: boolean;
  };
  index?: number;
}

export function KPICard({ title, value, icon: Icon, change, index = 0 }: KPICardProps) {
  return (
    <div
      style={{ animationDelay: `${index * 80}ms` }}
      className="group relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-6 transition-colors duration-200 hover:border-cyan-500/20 md:animate-in md:fade-in md:slide-in-from-bottom-4 md:fill-mode-both"
    >
      {/* Hairline accent — matches the login/landing glass-card signature */}
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      {/* Icon watermark */}
      <div className="pointer-events-none absolute -right-2 -top-2 opacity-[0.06] transition-opacity duration-200 group-hover:opacity-[0.1]">
        <Icon className="h-16 w-16 text-cyan-400" />
      </div>

      <div className="relative">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">
          {title}
        </p>
        <p className="mt-4 bg-gradient-to-r from-cyan-400 via-cyan-300 to-cyan-500 bg-clip-text font-mono text-3xl font-bold tracking-tight text-transparent tabular-nums">
          {value}
        </p>

        {change && (
          <div className="mt-4 flex items-center gap-2.5">
            <div
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                change.isPositive
                  ? "bg-cyan-500/10 text-cyan-400"
                  : "bg-rose-500/10 text-rose-400"
              )}
            >
              {change.isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span>
                {change.isPositive ? "+" : ""}
                {change.value}%
              </span>
            </div>
            <span className="text-[11px] text-zinc-600">{change.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}
