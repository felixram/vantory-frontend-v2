import { Truck } from "lucide-react";
import { DetailHeaderSkeleton } from "@/components/skeletons/DetailHeaderSkeleton";
import { CardGridSkeleton } from "@/components/skeletons/CardGridSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <DetailHeaderSkeleton icon={Truck} fallbackHref="/suppliers" />
      <CardGridSkeleton cards={3} cols={3} linesPerCard={3} />
    </div>
  );
}
