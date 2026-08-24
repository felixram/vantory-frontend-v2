import { Skeleton } from "@/components/ui/Skeleton";

// A vertical stack of bordered rows — for queue-style list pages
// (approvals, count review) that render cards, not a <table>.
export function CardListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl border border-zinc-800/60 bg-zinc-900/40 p-4">
          <Skeleton className="h-10 w-10 flex-shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
