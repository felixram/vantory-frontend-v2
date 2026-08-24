import { FolderTree } from "lucide-react";
import { DetailHeaderSkeleton } from "@/components/skeletons/DetailHeaderSkeleton";
import { CardGridSkeleton } from "@/components/skeletons/CardGridSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <DetailHeaderSkeleton icon={FolderTree} fallbackHref="/categories" />
      <CardGridSkeleton cards={4} cols={2} linesPerCard={2} />
    </div>
  );
}
