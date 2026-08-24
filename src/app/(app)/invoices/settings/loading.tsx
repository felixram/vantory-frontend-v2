import { Settings } from "lucide-react";
import { DetailHeaderSkeleton } from "@/components/skeletons/DetailHeaderSkeleton";
import { FormSkeleton } from "@/components/skeletons/FormSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8">
      <DetailHeaderSkeleton
        icon={Settings}
        fallbackHref="/invoices"
        gradient="from-indigo-500/20 to-violet-600/10"
        iconColor="text-indigo-400"
      />
      <FormSkeleton fields={4} />
    </div>
  );
}
