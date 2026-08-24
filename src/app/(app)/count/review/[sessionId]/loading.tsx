import { ClipboardCheck } from "lucide-react";
import { DetailHeaderSkeleton } from "@/components/skeletons/DetailHeaderSkeleton";
import { CardGridSkeleton } from "@/components/skeletons/CardGridSkeleton";
import { TableSkeleton } from "@/components/skeletons/TableSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <DetailHeaderSkeleton
        icon={ClipboardCheck}
        fallbackHref="/count/review"
        gradient="from-amber-500/20 to-amber-600/10"
        iconColor="text-amber-400"
      />
      <CardGridSkeleton cards={4} cols={2} linesPerCard={1} />
      <TableSkeleton cols={4} />
    </div>
  );
}
