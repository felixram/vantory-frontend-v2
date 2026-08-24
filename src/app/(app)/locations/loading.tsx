import { Building2 } from "lucide-react";
import { PageHeaderSkeleton } from "@/components/skeletons/PageHeaderSkeleton";
import { FilterBarSkeleton } from "@/components/skeletons/FilterBarSkeleton";
import { TableSkeleton } from "@/components/skeletons/TableSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <PageHeaderSkeleton icon={Building2} actions />
      <FilterBarSkeleton fields={2} />
      <TableSkeleton cols={4} />
    </div>
  );
}
