import { Users } from "lucide-react";
import { PageHeaderSkeleton } from "@/components/skeletons/PageHeaderSkeleton";
import { TableSkeleton } from "@/components/skeletons/TableSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <PageHeaderSkeleton icon={Users} actions />
      <TableSkeleton cols={5} />
    </div>
  );
}
