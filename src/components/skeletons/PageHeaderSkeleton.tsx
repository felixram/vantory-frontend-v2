import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";

interface PageHeaderSkeletonProps {
  icon: LucideIcon;
  /** Matches the amber/indigo variants some pages use instead of the default cyan. */
  gradient?: string;
  iconColor?: string;
  actions?: boolean;
}

export function PageHeaderSkeleton({
  icon: Icon,
  gradient = "from-cyan-500/20 to-cyan-600/10",
  iconColor = "text-cyan-400",
  actions = false,
}: PageHeaderSkeletonProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${gradient}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-3.5 w-56" />
        </div>
      </div>
      {actions && (
        <div className="flex flex-shrink-0 items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-9 rounded-xl" />
        </div>
      )}
    </div>
  );
}
