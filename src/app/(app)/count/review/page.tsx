import Link from "next/link";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { ClipboardCheck, ChevronRight, MapPin, Calendar, User, Package, Info } from "lucide-react";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";

interface CountReviewListPageProps {
  searchParams: Promise<{ notice?: string }>;
}

/**
 * Pending-review queue for elevated users (ADMIN sees every location,
 * MANAGER is auto-scoped to their own location server-side). No per-row
 * mutation happens here — each card just links into the detail page where
 * approve/reject actually live — so this stays a plain server component
 * with no client-side island, matching PurchaseOrderDetailPage's
 * fetch-then-render pattern rather than ApprovalsQueueList (which needs
 * "use client" because it fires mutations inline per row).
 */
export default async function CountReviewListPage({ searchParams }: CountReviewListPageProps) {
  const { notice } = await searchParams;
  const lockedLocationId = await getSelectedLocationId();
  const trpc = createServerTrpc();

  let sessions;
  let lockedLocationName: string | null = null;
  try {
    [sessions, lockedLocationName] = await Promise.all([
      trpc.inventoryCount.getCountsForReview.query({ location_id: lockedLocationId ?? undefined }),
      lockedLocationId ? trpc.location.getById.query({ id: lockedLocationId }).then((loc: { name: string }) => loc.name) : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/10">
            <ClipboardCheck className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Counts Pending Review</h1>
            <p className="text-sm text-zinc-500">Review and approve inventory counts submitted by counters</p>
          </div>
        </div>
        {lockedLocationName && <LocationLockedBadge locationName={lockedLocationName} />}
      </div>

      {notice === "unavailable" && (
        <div className="flex items-start gap-3 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-cyan-400" />
          <p className="text-sm text-zinc-300">
            That count session is no longer available for review — it may have already been processed or is not
            currently pending review.
          </p>
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
            <ClipboardCheck className="h-6 w-6 text-zinc-600" />
          </div>
          <p className="text-sm font-medium text-zinc-400">No counts pending review</p>
          <p className="mt-1 text-xs text-zinc-600">Submitted counts will appear here for approval</p>
        </div>
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            {sessions.length} count{sessions.length === 1 ? "" : "s"} awaiting review
          </p>
          <div className="space-y-3">
            {sessions.map((session: (typeof sessions)[number]) => (
              <Link
                key={session.id}
                href={`/count/review/${session.id}`}
                className="group flex items-center gap-4 rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5 transition-all duration-150 hover:border-cyan-500/30 hover:bg-zinc-800/40"
              >
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/10">
                  <ClipboardCheck className="h-6 w-6 text-amber-400" />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{session.week_identifier}</span>
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-400">
                      Pending
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {session.location_name}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {session.submitted_by_name}
                    </span>
                    <span className="flex items-center gap-1">
                      <Package className="h-3 w-3" />
                      {session.entry_count} item{session.entry_count === 1 ? "" : "s"}
                    </span>
                    {session.submitted_at && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(session.submitted_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                <ChevronRight className="h-5 w-5 flex-shrink-0 text-zinc-700 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-cyan-400" />
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
