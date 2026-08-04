interface DashboardPanelProps {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  children: React.ReactNode;
  index?: number;
}

export function DashboardPanel({ title, subtitle, icon: Icon, action, children, index = 0 }: DashboardPanelProps) {
  return (
    <div
      style={{ animationDelay: `${index * 80}ms` }}
      className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-6 md:animate-in md:fade-in md:slide-in-from-bottom-4 md:fill-mode-both"
    >
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="relative mb-4 flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {action}
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10">
            <Icon className="h-4 w-4 text-cyan-400" />
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
