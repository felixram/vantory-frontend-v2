import { CheckCircle2 } from "lucide-react";
import { CenteredLoadingSkeleton } from "@/components/skeletons/CenteredLoadingSkeleton";

export default function Loading() {
  return <CenteredLoadingSkeleton icon={CheckCircle2} />;
}
