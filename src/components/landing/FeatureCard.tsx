import { LucideIcon } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  index?: number;
}

export function FeatureCard({ icon: Icon, title, description, index = 0 }: FeatureCardProps) {
  return (
    <div
      style={{ animationDelay: `${index * 100}ms` }}
      className="group relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-6 transition-all duration-300 animate-in fade-in slide-in-from-bottom-6 [animation-fill-mode:both] hover:border-zinc-700/60 hover:shadow-xl hover:shadow-cyan-500/[0.03]"
    >
      {/* Hover gradient */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan-500/[0.03] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      {/* Icon */}
      <div className="relative mb-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 transition-all duration-300 group-hover:bg-cyan-500/15 group-hover:shadow-lg group-hover:shadow-cyan-500/10">
          <Icon className="h-6 w-6 text-cyan-400" />
        </div>
        <div className="absolute inset-0 rounded-xl bg-cyan-500/20 opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-50" />
      </div>

      <h3 className="relative mb-3 text-lg font-semibold text-white transition-colors duration-300 group-hover:text-cyan-50">
        {title}
      </h3>
      <p className="relative text-sm leading-relaxed text-zinc-400">{description}</p>

      {/* Bottom accent */}
      <div className="absolute bottom-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
    </div>
  );
}
