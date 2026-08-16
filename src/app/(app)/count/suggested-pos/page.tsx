import Link from "next/link";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { createServerTrpc } from "@/lib/trpc-server";
import { SuggestedPOsClient } from "@/components/count/SuggestedPOsClient";

interface SuggestedPOsPageProps {
  searchParams: Promise<{ session_id?: string; location_id?: string }>;
}

function InfoScreen({ icon, title, message, href, linkLabel }: { icon: React.ReactNode; title: string; message: string; href: string; linkLabel: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-6 text-center">
      {icon}
      <div>
        <h1 className="text-xl font-bold text-white">{title}</h1>
        <p className="mt-2 text-sm text-zinc-500">{message}</p>
      </div>
      <Link
        href={href}
        className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
      >
        {linkLabel}
      </Link>
    </div>
  );
}

/**
 * Server-fetches the suggested PO computation (grouped-by-supplier
 * low-stock items) for a just-approved count session and hands it to the
 * client island that owns all the editable qty/unit/price/submit
 * interactivity. Mirrors CountReviewDetailPage's fetch-then-render split.
 *
 * getSuggestedPOs throws BAD_REQUEST when the session isn't COMPLETED yet
 * (an expected race — e.g. double-clicking through from the approve dialog)
 * rather than a crash, so it renders an inline info screen instead of an
 * error boundary. Suppliers that already have a PO from this session aren't
 * an error at all — they're excluded from suggestedPOs and reported via
 * alreadyOrdered instead, so a revisit (partial creation, stale link) shows
 * only what's still outstanding.
 */
export default async function SuggestedPOsPage({ searchParams }: SuggestedPOsPageProps) {
  const { session_id: sessionId, location_id: locationId } = await searchParams;

  if (!sessionId || !locationId) {
    return (
      <InfoScreen
        icon={<AlertTriangle className="h-12 w-12 text-amber-400" />}
        title="Missing Session"
        message="This link is missing the count session or location to generate suggestions for."
        href="/count/review"
        linkLabel="Back to Reviews"
      />
    );
  }

  const trpc = createServerTrpc();

  let data;
  try {
    data = await trpc.inventoryCount.getSuggestedPOs.query({ session_id: sessionId, location_id: locationId });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    if (
      error instanceof TRPCClientError &&
      (error.data?.code === "BAD_REQUEST" || error.data?.code === "NOT_FOUND" || error.data?.code === "FORBIDDEN")
    ) {
      return (
        <InfoScreen
          icon={<AlertTriangle className="h-12 w-12 text-amber-400" />}
          title="Suggestions Unavailable"
          message={error.message || "This count session isn't ready for purchase order suggestions."}
          href="/count/review"
          linkLabel="Back to Reviews"
        />
      );
    }
    throw error;
  }

  if (data.suggestedPOs.length === 0 && data.alreadyOrdered.length > 0) {
    return (
      <InfoScreen
        icon={<CheckCircle2 className="h-12 w-12 text-emerald-400" />}
        title="Suggested Orders Already Created"
        message={`All ${data.alreadyOrdered.length} suggested purchase order${data.alreadyOrdered.length !== 1 ? "s" : ""} from this count have already been created.`}
        href="/purchase-orders"
        linkLabel="View Purchase Orders"
      />
    );
  }

  if (data.suggestedPOs.length === 0 && data.skipped.length === 0) {
    return (
      <InfoScreen
        icon={<CheckCircle2 className="h-12 w-12 text-emerald-400" />}
        title="All Stock Levels OK"
        message="No items need reordering at this time."
        href="/dashboard"
        linkLabel="Back to Dashboard"
      />
    );
  }

  return (
    <SuggestedPOsClient
      key={`${sessionId}-${locationId}`}
      sessionId={sessionId}
      locationId={locationId}
      initialSuggestedPOs={data.suggestedPOs}
      initialSkipped={data.skipped}
      initialAlreadyOrdered={data.alreadyOrdered}
    />
  );
}
