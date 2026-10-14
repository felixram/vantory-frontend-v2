"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardCheck,
  Play,
  CheckCircle2,
  MapPin,
  WifiOff,
  ShoppingCart,
  Search,
  X,
  AlertTriangle,
  ArrowLeft,
  Clock,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLocations } from "@/hooks/useLocations";
import { useSelectedLocation } from "@/hooks/useSelectedLocation";
import { useInventoryCount } from "@/hooks/useInventoryCount";
import { TallyCard } from "@/components/count/TallyCard";
import { CategoryNav } from "@/components/count/CategoryNav";
import { SyncStatusBar } from "@/components/count/SyncStatusBar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DetailBackButton } from "@/components/ui/detail-back-button";

/**
 * CountPage — the tally screen for the current week's inventory count.
 * Rendered inside the normal authenticated app shell (sidebar visible).
 * Magic-link entry (unauthenticated deep link) is handled by the separate
 * top-level `/count-entry` route, which redirects here once authenticated.
 */
export default function CountPage() {
  const { user, isLoading } = useAuth();
  const { selectedLocationId, isReady: locationReady } = useSelectedLocation();

  if (isLoading || !user || !locationReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-cyan-400" />
      </div>
    );
  }

  if (user.role === "ADMIN") {
    // Sidebar has a specific location locked — count that one directly
    // instead of asking again (still falls back to the picker for "All
    // Locations", since counting requires picking exactly one).
    if (selectedLocationId) {
      return <InventoryCountContent locationId={selectedLocationId} />;
    }
    return <AdminLocationPicker />;
  }

  // MANAGER/USER: backend infers their assigned location automatically
  return <InventoryCountContent />;
}

function AdminLocationPicker() {
  const { locations, isLoading } = useLocations();
  const [selectedLocationId, setSelectedLocationId] = useState<string>("");
  const router = useRouter();

  if (selectedLocationId) {
    return (
      <InventoryCountContent
        locationId={selectedLocationId}
        onBackToLocationList={() => setSelectedLocationId("")}
      />
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-6">
      <div className="absolute left-4 top-4">
        <DetailBackButton fallbackHref="/dashboard" />
      </div>

      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-cyan-500/10 ring-1 ring-cyan-500/20">
        <MapPin className="h-10 w-10 text-cyan-400" />
      </div>

      <div className="text-center">
        <h1 className="text-2xl font-bold text-white">Select Location</h1>
        <p className="mt-2 text-sm text-zinc-500">Choose which location to perform the inventory count for.</p>
      </div>

      {isLoading ? (
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-cyan-400" />
      ) : locations.length === 0 ? (
        <p className="text-sm text-zinc-500">No locations found.</p>
      ) : (
        <div className="flex w-full max-w-xs flex-col gap-2">
          {locations.map((loc) => (
            <button
              key={loc.id}
              onClick={() => setSelectedLocationId(loc.id)}
              className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3.5 text-left text-sm font-medium text-zinc-200 transition-colors hover:border-cyan-500/40 hover:bg-cyan-500/5"
            >
              {loc.name}
              <MapPin className="h-4 w-4 flex-shrink-0 text-zinc-600" />
            </button>
          ))}
        </div>
      )}

      <button
        onClick={() => router.push("/dashboard")}
        className="text-sm text-zinc-500 transition-colors hover:text-zinc-300"
      >
        Cancel
      </button>
    </div>
  );
}

function InventoryCountContent({
  locationId,
  onBackToLocationList,
}: {
  locationId?: string;
  /** Set only when reached via AdminLocationPicker — "back" should return to
   * the location list (a same-page state, no history entry of its own)
   * instead of leaving the count flow entirely. */
  onBackToLocationList?: () => void;
}) {
  const {
    session,
    entriesByCategory,
    progressByCategory,
    totalCounted,
    totalItems,
    allCounted,
    partialEntries,
    partialCount,
    syncStatus,
    pendingCount,
    isInitializing,
    isStarting,
    isCompleting,
    countItem,
    setPartialFlag,
    startNewSession,
    completeCount,
    retrySync,
    startError,
    completedThisWeek,
    completedWeekId,
    completedSessionId,
    completedLocationId,
    completedStatus,
    suggestedPOsCreated,
    rejectionReason,
  } = useInventoryCount(locationId);

  const { isElevated } = useAuth();
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showOnlyPartial, setShowOnlyPartial] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [showBackDialog, setShowBackDialog] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  const [offlineNoticeDismissed, setOfflineNoticeDismissed] = useState(false);

  // Subscribe to browser online/offline events — setState only ever happens
  // inside these callbacks, never synchronously in the effect body.
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Transient offline notice: visible (derived at render time) once, then
  // auto-dismissed after 4s. The effect only starts a timer — the actual
  // setState call happens inside the timeout callback, not the effect body.
  const showOfflineNotice = !isInitializing && !isOnline && !session && !completedThisWeek && !offlineNoticeDismissed;
  useEffect(() => {
    if (!showOfflineNotice) return;
    const timer = setTimeout(() => setOfflineNoticeDismissed(true), 4000);
    return () => clearTimeout(timer);
  }, [showOfflineNotice]);

  // Leaving the count flow: back to the location list if we came from
  // AdminLocationPicker (a same-page state change, not real navigation —
  // router.back() wouldn't land there), otherwise to the dashboard.
  const goBack = useCallback(() => {
    if (onBackToLocationList) {
      onBackToLocationList();
    } else {
      router.push("/dashboard");
    }
  }, [onBackToLocationList, router]);

  const handleBack = useCallback(() => {
    if (pendingCount > 0) {
      setShowBackDialog(true);
    } else {
      goBack();
    }
  }, [pendingCount, goBack]);

  const confirmBack = useCallback(() => {
    goBack();
  }, [goBack]);

  const categories = Array.from(entriesByCategory.keys());

  // Auto-select the first category once entries load. Guarding on
  // `activeCategory === null` (rather than an effect) means this only ever
  // fires once — the same compare-and-set-in-render pattern as
  // useStockUnitState, just without needing a "previous value" snapshot
  // since we never want to re-trigger once a category has been chosen.
  if (categories.length > 0 && activeCategory === null) {
    setActiveCategory(categories[0] ?? null);
  }

  const isSearching = searchQuery.trim().length > 0;
  const activeEntries = showOnlyPartial
    ? partialEntries
    : isSearching
      ? Array.from(entriesByCategory.values())
          .flat()
          .filter((entry) => {
            const q = searchQuery.toLowerCase();
            return (
              entry.product_name.toLowerCase().includes(q) || (entry.product_sku?.toLowerCase().includes(q) ?? false)
            );
          })
      : activeCategory
        ? (entriesByCategory.get(activeCategory) ?? [])
        : [];

  // Note: completeSession (submission) never actually updates stock — that
  // only happens on manager approval — so there's no "suggested POs" prompt
  // here. The counter finds out on the Count Completed screen below
  // (gated on completedStatus === "COMPLETED") once that's happened.
  const handleComplete = useCallback(async () => {
    await completeCount();
  }, [completeCount]);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-cyan-400" />
        <p className="text-sm text-zinc-400">Loading count session...</p>
      </div>
    );
  }

  // Count already completed this week
  if (completedThisWeek) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-6">
        <div className="absolute left-4 top-4">
          {onBackToLocationList ? (
            <button
              onClick={onBackToLocationList}
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-zinc-800 text-zinc-400 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back</span>
            </button>
          ) : (
            <DetailBackButton fallbackHref="/dashboard" />
          )}
        </div>

        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
          <CheckCircle2 className="h-10 w-10 text-emerald-400" />
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">Count Completed</h1>
          <p className="mt-2 text-sm text-zinc-500">
            The inventory count for <span className="font-medium text-zinc-300">{completedWeekId}</span> has already
            been submitted.
          </p>
          <p className="mt-1 text-xs text-zinc-600">A new count can be started next week.</p>
        </div>

        {/* Stock only updates once a manager approves — getSuggestedPOs
            rejects the request until then, so don't offer an action that
            would just error. Let the counter know why instead. */}
        {completedStatus === "PENDING_REVIEW" && (
          <div className="flex w-full max-w-xs items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
            <Clock className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
            <p className="text-sm text-amber-300">
              Awaiting manager review. Stock levels and purchase-order suggestions will update once this count is
              approved.
            </p>
          </div>
        )}

        {/* Elevated users skip review entirely — mirror the amber notice
            above with an explicit positive confirmation instead of just
            silently not showing it, so the "no review needed" behavior
            reads as intentional rather than looking like a missing state. */}
        {completedStatus === "COMPLETED" && (
          <div className="flex w-full max-w-xs items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-400" />
            <p className="text-sm text-emerald-300">Stock updated — no review needed.</p>
          </div>
        )}

        <div className="flex w-full max-w-xs flex-col gap-3">
          {completedStatus === "COMPLETED" && completedSessionId && completedLocationId && !suggestedPOsCreated && (
            <button
              onClick={() => router.push(`/count/suggested-pos?session_id=${completedSessionId}&location_id=${completedLocationId}`)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 text-base font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors hover:from-cyan-500/30 hover:to-cyan-600/20"
            >
              <ShoppingCart className="h-4 w-4" />
              Review Suggested POs
            </button>
          )}
          <button
            onClick={() => router.push("/dashboard")}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 text-base font-medium text-zinc-300 transition-colors hover:bg-zinc-800"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // No active session: prompt to start
  if (!session) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-6">
        <div className="absolute left-4 top-4">
          {onBackToLocationList ? (
            <button
              onClick={onBackToLocationList}
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-zinc-800 text-zinc-400 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back</span>
            </button>
          ) : (
            <DetailBackButton fallbackHref="/dashboard" />
          )}
        </div>

        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-cyan-500/10 ring-1 ring-cyan-500/20">
          <ClipboardCheck className="h-10 w-10 text-cyan-400" />
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">Inventory Count</h1>
          <p className="mt-2 text-sm text-zinc-500">
            No active count for this week.
            <br />
            Start a new count to begin tallying your stock.
          </p>
        </div>

        {showOfflineNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-400">
            <WifiOff className="h-4 w-4 flex-shrink-0" />
            You&apos;re offline. Showing last known state.
          </div>
        )}

        <button
          onClick={() => startNewSession().catch(() => {})}
          disabled={isStarting}
          className="flex h-14 w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-cyan-500 text-base font-semibold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isStarting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
              Starting...
            </>
          ) : (
            <>
              <Play className="h-5 w-5" />
              Start Inventory Count
            </>
          )}
        </button>

        {startError && <p className="max-w-xs text-center text-sm text-red-400">{startError.message}</p>}
      </div>
    );
  }

  // Active session: tally interface
  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 pb-20">
      {/* Header */}
      <div className="sticky top-0 z-40 border-b border-zinc-800/60 bg-zinc-950/95 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={handleBack}
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-800/60 hover:text-zinc-300"
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-base font-semibold text-white">Inventory Count</h1>
              <p className="text-xs text-zinc-500">{session.week_identifier}</p>
            </div>
          </div>

          {/* Overall progress */}
          <div className="flex flex-col items-end gap-1">
            <span className="text-sm font-semibold tabular-nums text-white">
              {totalCounted}
              <span className="text-zinc-600">/{totalItems}</span>
            </span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-cyan-500 transition-all duration-500"
                style={{ width: totalItems > 0 ? `${(totalCounted / totalItems) * 100}%` : "0%" }}
              />
            </div>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (e.target.value) setShowOnlyPartial(false);
            }}
            placeholder="Search products..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 py-2 pl-9 pr-9 text-base text-white placeholder:text-zinc-600 focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Category nav — hidden while searching or filtered to partial items */}
        {categories.length > 0 && !isSearching && !showOnlyPartial && (
          <div className="mt-3">
            <CategoryNav
              categories={categories}
              activeCategory={activeCategory ?? categories[0] ?? ""}
              onSelect={setActiveCategory}
              progressByCategory={progressByCategory}
            />
          </div>
        )}
      </div>

      {/* Rejection banner — shown when a manager sent this session back for recount */}
      {rejectionReason && (
        <div className="mx-4 mt-3 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
          <p className="text-sm text-amber-300">
            <span className="font-medium">Sent back for recount:</span> {rejectionReason}
          </p>
        </div>
      )}

      {/* Partial-items banner — the whole point of this feature: make it
          impossible to forget an item you started counting across storage
          spots but never finished. Persistent (not auto-dismissed) and
          blocks Complete Count below until resolved. */}
      {partialCount > 0 && (
        <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 flex-shrink-0 text-amber-400" />
            <p className="text-sm text-amber-300">
              {partialCount} item{partialCount === 1 ? "" : "s"} partially counted — finish or mark{" "}
              {partialCount === 1 ? "it" : "them"} done before completing.
            </p>
          </div>
          <button
            onClick={() => setShowOnlyPartial((v) => !v)}
            className="flex-shrink-0 rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/30"
          >
            {showOnlyPartial ? "Show all" : "View"}
          </button>
        </div>
      )}

      {/* Tally cards */}
      <div className="flex-1 space-y-3 px-4 py-4">
        {activeEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            {showOnlyPartial ? (
              <>
                <CheckCircle2 className="mb-3 h-10 w-10 text-emerald-500" />
                <p className="text-sm text-zinc-500">No partially-counted items</p>
              </>
            ) : isSearching ? (
              <>
                <Search className="mb-3 h-10 w-10 text-zinc-600" />
                <p className="text-sm text-zinc-500">No products matching &quot;{searchQuery}&quot;</p>
              </>
            ) : (
              <>
                <CheckCircle2 className="mb-3 h-10 w-10 text-emerald-500" />
                <p className="text-sm text-zinc-500">All items in this category counted</p>
              </>
            )}
          </div>
        ) : (
          activeEntries.map((entry) => (
            <TallyCard key={entry.id} entry={entry} onCount={countItem} onSetPartial={setPartialFlag} />
          ))
        )}
      </div>

      {/* Complete count button */}
      {allCounted && (
        <div className="fixed bottom-16 left-0 right-0 px-4">
          <button
            onClick={() => setShowCompleteDialog(true)}
            disabled={isCompleting}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-base font-semibold text-white shadow-lg shadow-emerald-500/20 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isCompleting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Completing...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-5 w-5" />
                Complete Count
              </>
            )}
          </button>
        </div>
      )}

      {/* Sync status bar */}
      <SyncStatusBar status={syncStatus} pendingCount={pendingCount} onRetry={retrySync} />

      {/* Confirm complete dialog */}
      <ConfirmDialog
        open={showCompleteDialog}
        onOpenChange={setShowCompleteDialog}
        title="Complete inventory count?"
        description={
          isElevated
            ? `This will update stock quantities for all counted items and create stock movement records for any variances. This action cannot be undone. ${totalCounted} items counted · ${session.week_identifier}.`
            : `This will submit your count for manager review. Stock won't update until it's approved. ${totalCounted} items counted · ${session.week_identifier}.`
        }
        confirmText={isElevated ? "Confirm & Update Stock" : "Submit for Review"}
        isLoading={isCompleting}
        onConfirm={handleComplete}
      />

      {/* Confirm leave with unsaved changes */}
      <ConfirmDialog
        open={showBackDialog}
        onOpenChange={setShowBackDialog}
        title="Leave count in progress?"
        description={`You have ${pendingCount} unsaved ${pendingCount === 1 ? "entry" : "entries"} that haven't synced yet. If you leave now, those changes will be lost.`}
        destructive
        confirmText="Leave anyway"
        cancelText="Keep counting"
        onConfirm={confirmBack}
      />
    </div>
  );
}
