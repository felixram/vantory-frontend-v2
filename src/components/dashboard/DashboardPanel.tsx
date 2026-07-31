interface DashboardPanelProps {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardPanel({ title, subtitle, icon: Icon, action, children }: DashboardPanelProps) {
  return (
    <div className="rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-6">
      <div className="mb-4 flex items-start justify-between">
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
