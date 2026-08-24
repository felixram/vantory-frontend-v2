import { Boxes } from "lucide-react";
import { PageHeaderSkeleton } from "@/components/skeletons/PageHeaderSkeleton";
import { KPIRowSkeleton } from "@/components/skeletons/KPIRowSkeleton";
import { FilterBarSkeleton } from "@/components/skeletons/FilterBarSkeleton";
import { TableSkeleton } from "@/components/skeletons/TableSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <PageHeaderSkeleton icon={Boxes} actions />
      <KPIRowSkeleton count={4} />
      <FilterBarSkeleton fields={4} />
      <TableSkeleton cols={6} />
    </div>
  );
}
