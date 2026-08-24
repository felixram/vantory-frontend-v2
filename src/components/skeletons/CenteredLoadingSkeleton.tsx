import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";

// Matches the centered InfoScreen-style layout some pages fall back to
// (missing params, permission gates) — used where the real content is
// handed off to a client island right after a minimal server fetch.
export function CenteredLoadingSkeleton({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950 px-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-900/60">
        <Icon className="h-8 w-8 animate-pulse text-zinc-700" />
      </div>
      <div className="flex flex-col items-center gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-56" />
      </div>
    </div>
  );
}
