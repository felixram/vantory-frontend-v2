import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { DetailBackButton } from "@/components/ui/detail-back-button";

interface DetailHeaderSkeletonProps {
  icon: LucideIcon;
  fallbackHref: string;
  gradient?: string;
  iconColor?: string;
}

// The back button is real and functional (not a placeholder) — no reason
// to make someone wait for data just to leave the page they're already on.
export function DetailHeaderSkeleton({
  icon: Icon,
  fallbackHref,
  gradient = "from-cyan-500/20 to-cyan-600/10",
  iconColor = "text-cyan-400",
}: DetailHeaderSkeletonProps) {
  return (
    <div className="flex items-center gap-3">
      <DetailBackButton fallbackHref={fallbackHref} />
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${gradient}`}>
        <Icon className={`h-5 w-5 ${iconColor}`} />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-3.5 w-24" />
      </div>
    </div>
  );
}
