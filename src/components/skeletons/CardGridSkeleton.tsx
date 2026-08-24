import { Skeleton } from "@/components/ui/Skeleton";

interface CardGridSkeletonProps {
  cards?: number;
  linesPerCard?: number;
  cols?: 1 | 2 | 3;
}

// Bordered info-card grid — for detail pages' summary sections and the
// reports index's ReportCard links.
export function CardGridSkeleton({ cards = 3, linesPerCard = 4, cols = 3 }: CardGridSkeletonProps) {
  const colsClass =
    cols === 1 ? "grid-cols-1" : cols === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className={`grid gap-4 ${colsClass}`}>
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-zinc-800/60 bg-zinc-900/40 p-5">
          <Skeleton className="h-4 w-24" />
          {Array.from({ length: linesPerCard }).map((_, l) => (
            <Skeleton key={l} className="h-3 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
