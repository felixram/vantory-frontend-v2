import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportCardProps {
  href: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  metricValue: string;
  metricLabel: string;
  valueClassName?: string;
}

export function ReportCard({ href, title, description, icon: Icon, metricValue, metricLabel, valueClassName }: ReportCardProps) {
  return (
    <Link
      href={href}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-6 transition-colors duration-200 hover:border-cyan-500/20"
    >
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />
      <div className="pointer-events-none absolute -right-2 -top-2 opacity-[0.06] transition-opacity duration-200 group-hover:opacity-[0.1]">
        <Icon className="h-16 w-16 text-cyan-400" />
      </div>

      <div className="relative flex items-center gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <Icon className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-white">{title}</h3>
          <p className="text-xs text-zinc-500">{description}</p>
        </div>
      </div>

      <div className="relative mt-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">{metricLabel}</p>
        <p className={cn("mt-2 font-mono text-3xl font-bold tabular-nums", valueClassName ?? "text-white")}>{metricValue}</p>
      </div>

      <div className="relative mt-6 flex items-center justify-between border-t border-zinc-800/50 pt-3">
        <span className="text-[10px] font-medium uppercase tracking-widest text-zinc-600">View report</span>
        <ChevronRight className="h-4 w-4 text-zinc-600 transition-all duration-200 group-hover:translate-x-1 group-hover:text-cyan-400" />
      </div>
    </Link>
  );
}
