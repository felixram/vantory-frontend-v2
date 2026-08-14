import { MapPin } from "lucide-react";

/**
 * Non-interactive indicator shown in place of a page's own location filter
 * when the sidebar's LocationSwitcher has a specific location locked —
 * mirrors LocationSwitcher.tsx's own `isLocked` branch styling so the same
 * "you're scoped to one location" visual language is consistent everywhere.
 */
export function LocationLockedBadge({ locationName }: { locationName: string }) {
  return (
    <div className="relative flex h-10 flex-shrink-0 items-center gap-2 overflow-hidden rounded-xl border border-cyan-500/20 bg-cyan-500/[0.05] px-3.5">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/60 to-transparent" />
      <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />
      <span className="truncate text-sm font-medium text-cyan-300">{locationName}</span>
    </div>
  );
}
