import { ClipboardList } from "lucide-react";
import { PageHeaderSkeleton } from "@/components/skeletons/PageHeaderSkeleton";
import { FilterBarSkeleton } from "@/components/skeletons/FilterBarSkeleton";
import { TableSkeleton } from "@/components/skeletons/TableSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <PageHeaderSkeleton icon={ClipboardList} actions />
      <FilterBarSkeleton fields={3} />
      <TableSkeleton cols={6} />
    </div>
  );
}
