import { ClipboardCheck } from "lucide-react";
import { PageHeaderSkeleton } from "@/components/skeletons/PageHeaderSkeleton";
import { Skeleton } from "@/components/ui/Skeleton";
import { CardGridSkeleton } from "@/components/skeletons/CardGridSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <PageHeaderSkeleton icon={ClipboardCheck} gradient="from-amber-500/20 to-amber-600/10" iconColor="text-amber-400" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-32 rounded-xl" />
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>
      <CardGridSkeleton cards={1} cols={1} linesPerCard={6} />
    </div>
  );
}
