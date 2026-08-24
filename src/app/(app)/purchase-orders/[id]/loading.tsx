import { ClipboardList } from "lucide-react";
import { DetailHeaderSkeleton } from "@/components/skeletons/DetailHeaderSkeleton";
import { CardGridSkeleton } from "@/components/skeletons/CardGridSkeleton";
import { TableSkeleton } from "@/components/skeletons/TableSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <DetailHeaderSkeleton icon={ClipboardList} fallbackHref="/purchase-orders" />
      <CardGridSkeleton cards={3} cols={2} linesPerCard={2} />
      <TableSkeleton cols={5} />
    </div>
  );
}
