import { ClipboardList } from "lucide-react";
import { PageHeaderSkeleton } from "@/components/skeletons/PageHeaderSkeleton";
import { CardGridSkeleton } from "@/components/skeletons/CardGridSkeleton";
import { TableSkeleton } from "@/components/skeletons/TableSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <PageHeaderSkeleton icon={ClipboardList} />
      <CardGridSkeleton cards={3} cols={3} linesPerCard={2} />
      <TableSkeleton cols={5} />
    </div>
  );
}
