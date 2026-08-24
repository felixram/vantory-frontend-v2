import { BarChart3 } from "lucide-react";
import { PageHeaderSkeleton } from "@/components/skeletons/PageHeaderSkeleton";
import { CardGridSkeleton } from "@/components/skeletons/CardGridSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <PageHeaderSkeleton icon={BarChart3} />
      <CardGridSkeleton cards={4} cols={2} linesPerCard={3} />
    </div>
  );
}
