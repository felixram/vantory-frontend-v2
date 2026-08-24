import { Skeleton } from "@/components/ui/Skeleton";

export function FilterBarSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {Array.from({ length: fields }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-40 rounded-xl" />
      ))}
    </div>
  );
}
