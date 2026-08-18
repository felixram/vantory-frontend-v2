import { redirect, notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { CountReviewDetailClient } from "@/components/count/CountReviewDetailClient";
import type { CountReviewEntry } from "@/types/inventoryCount";

interface CountReviewDetailPageProps {
  params: Promise<{ sessionId: string }>;
}

/**
 * Server-fetches the review detail (session + entries) and hands it to the
 * client island that owns the interactive parts (debounced qty edits,
 * approve/reject). Mirrors PurchaseOrderDetailPage's fetch-then-render
 * split rather than v1's all-client useQuery approach.
 *
 * getCountReviewDetail throws BAD_REQUEST when the session isn't
 * PENDING_REVIEW anymore — e.g. another elevated user already approved or
 * rejected it between the list render and this click, or a manager's
 * reject reopened it for recount. That's an expected race in a review
 * queue, not a crash: redirect back to the list with a notice instead of
 * surfacing an error boundary. FORBIDDEN (a manager viewing a session
 * outside their location) is handled the same way — nothing actionable
 * for the user to do about it here.
 */
export default async function CountReviewDetailPage({ params }: CountReviewDetailPageProps) {
  const { sessionId } = await params;
  const trpc = createServerTrpc();

  let data;
  try {
    data = await trpc.inventoryCount.getCountReviewDetail.query({ session_id: sessionId });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      notFound();
    }
    if (
      error instanceof TRPCClientError &&
      (error.data?.code === "BAD_REQUEST" || error.data?.code === "FORBIDDEN")
    ) {
      redirect("/count/review?notice=unavailable");
    }
    throw error;
  }

  // The router's inferred `unit` type is `string | string[]` (it falls back
  // through product.unit, which is a text[] column, when neither the entry
  // nor the product's defaultUnit have a value). Normalize to a single
  // display string here rather than leaking that union into the client
  // component's props.
  const entries: CountReviewEntry[] = data.entries.map(
    (entry: (typeof data.entries)[number]) => ({
      ...entry,
      unit: Array.isArray(entry.unit) ? (entry.unit[0] ?? "each") : entry.unit,
    })
  );

  return <CountReviewDetailClient session={data.session} entries={entries} />;
}
