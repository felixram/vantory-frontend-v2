import { ClipboardCheck } from "lucide-react";
import { PageHeaderSkeleton } from "@/components/skeletons/PageHeaderSkeleton";
import { CardListSkeleton } from "@/components/skeletons/CardListSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <PageHeaderSkeleton icon={ClipboardCheck} gradient="from-amber-500/20 to-amber-600/10" iconColor="text-amber-400" />
      <CardListSkeleton rows={4} />
    </div>
  );
}
