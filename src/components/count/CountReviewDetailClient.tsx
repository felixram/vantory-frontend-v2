"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ClipboardCheck,
  MapPin,
  User,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShoppingCart,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReasonDialog } from "@/components/ui/reason-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { CountReviewDetail, CountReviewEntry } from "@/types/inventoryCount";

interface CountReviewDetailClientProps {
  session: CountReviewDetail["session"];
  entries: CountReviewEntry[];
}

function varianceClass(variance: number) {
  if (variance < 0) return "text-red-400";
  if (variance > 0) return "text-emerald-400";
  return "text-zinc-600";
}

/**
 * Client island for the review detail page. Server component above fetches
 * session + entries once; this owns everything interactive: per-row
 * reviewed_qty overrides (debounced 600ms, same as every other inline-edit
 * in this app — see useDebouncedCallback), approve, and reject.
 *
 * reviewed_qty edits are fire-and-forget against the server (no refetch
 * loop here) — the input's own local state is the source of truth for what
 * the user sees, and approveCount ultimately reads whatever was last
 * persisted. Approve/Reject both navigate away on success, so there's
 * nothing to keep in sync afterward.
 */
export function CountReviewDetailClient({ session, entries }: CountReviewDetailClientProps) {
  const router = useRouter();
  const utils = trpc.useUtils();

  // Local edits keyed by entry id, mirroring v1's CountReviewPage — lets
  // each keystroke update the input instantly while the mutation itself is
  // debounced separately.
  const [localEdits, setLocalEdits] = useState<Record<string, string>>({});
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showSuggestedPOsPrompt, setShowSuggestedPOsPrompt] = useState(false);
  const [lowStockTarget, setLowStockTarget] = useState<{ session_id: string; location_id: string } | null>(null);

  const adjustMutation = trpc.inventoryCount.adjustCountEntry.useMutation({
    onError: (error) => toast.error(error.message || "Failed to save reviewed quantity"),
  });

  const approveMutation = trpc.inventoryCount.approveCount.useMutation({
    onError: (error) => toast.error(error.message || "Failed to approve count"),
  });

  const rejectMutation = trpc.inventoryCount.rejectCount.useMutation({
    onError: (error) => toast.error(error.message || "Failed to reject count"),
  });

  const debouncedAdjust = useDebouncedCallback((entryId: string, value: string) => {
    const numValue = value === "" ? null : parseFloat(value);
    if (value !== "" && Number.isNaN(numValue)) return;
    adjustMutation.mutate({ entry_id: entryId, reviewed_qty: numValue });
  }, 600);

  function handleReviewedQtyChange(entryId: string, value: string) {
    setLocalEdits((prev) => ({ ...prev, [entryId]: value }));
    debouncedAdjust(entryId, value);
  }

  async function handleApprove() {
    const result = await approveMutation.mutateAsync({ session_id: session.id });
    setShowApproveDialog(false);
    toast.success(result.message);
    // The counter's own /count page caches this session via
    // getActiveSession (staleTime:0 + refetchOnMount:"always" still shows
    // the cached value on the *first* render of a fresh mount before the
    // background refetch resolves) — invalidate here so that refetch
    // reflects the real post-approval status instead of racing it.
    await utils.inventoryCount.getActiveSession.invalidate();
    if (result.hasLowStockItems && result.location_id) {
      setLowStockTarget({ session_id: result.session_id, location_id: result.location_id });
      setShowSuggestedPOsPrompt(true);
    } else {
      router.push("/count/review");
    }
  }

  async function handleReject(reason: string) {
    const result = await rejectMutation.mutateAsync({ session_id: session.id, reason });
    toast.success(result.message);
    await utils.inventoryCount.getActiveSession.invalidate();
    router.push("/count/review");
  }

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-start gap-3">
        <DetailBackButton fallbackHref="/count/review" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/10">
          <ClipboardCheck className="h-5 w-5 text-amber-400" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Review Count</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-500">
            <span className="font-medium text-zinc-300">{session.week_identifier}</span>
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {session.location_name}
            </span>
            <span className="flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              Submitted by {session.submitted_by_name}
            </span>
            {session.submitted_at && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(session.submitted_at).toLocaleString()}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRejectDialog(true)}
            disabled={approveMutation.isPending || rejectMutation.isPending}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-br from-rose-500/20 to-rose-600/10 px-3.5 text-sm font-medium text-rose-400 ring-1 ring-inset ring-rose-500/25 transition-colors duration-150 hover:from-rose-500/30 hover:to-rose-600/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            Reject
          </button>
          <button
            type="button"
            onClick={() => setShowApproveDialog(true)}
            disabled={approveMutation.isPending || rejectMutation.isPending}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-3.5 text-sm font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors duration-150 hover:from-cyan-500/30 hover:to-cyan-600/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            Approve
          </button>
        </div>
      </div>

      {session.is_self_reviewed && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
          <p className="text-sm text-amber-200/90">
            You counted this session yourself. You can still approve or reject it — this is just a heads-up, not a
            restriction.
          </p>
        </div>
      )}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-zinc-800/60 sm:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800/60 bg-zinc-900/80">
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-zinc-500">
                Product
              </th>
              <th className="hidden px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-zinc-500 lg:table-cell">
                SKU
              </th>
              <th className="hidden px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-zinc-500 lg:table-cell">
                Category
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-zinc-500">
                Expected
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-zinc-500">
                Counted
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-zinc-500">
                Variance
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-zinc-500">
                Reviewed Qty
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-zinc-500">
                Unit
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/40">
            {entries.map((entry) => {
              const localValue = localEdits[entry.id];
              const displayReviewedQty =
                localValue !== undefined ? localValue : entry.reviewed_qty !== null ? String(entry.reviewed_qty) : "";

              return (
                <tr key={entry.id} className="transition-colors duration-150 hover:bg-zinc-800/20">
                  <td className="px-4 py-3 text-sm font-medium text-white">{entry.product_name}</td>
                  <td className="hidden px-4 py-3 text-sm text-zinc-500 lg:table-cell">{entry.sku || "—"}</td>
                  <td className="hidden px-4 py-3 text-sm text-zinc-500 lg:table-cell">
                    {entry.category_name || "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-sm tabular-nums text-zinc-400">
                    {parseFloat(entry.expected_qty.toFixed(2))}
                  </td>
                  <td className="px-4 py-3 text-right text-sm tabular-nums text-white">
                    {entry.counted_qty !== null ? entry.counted_qty : <span className="text-zinc-600">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right text-sm tabular-nums">
                    {entry.variance !== null ? (
                      <span className={cn("font-medium", varianceClass(entry.variance))}>
                        {entry.variance > 0 ? "+" : ""}
                        {parseFloat(entry.variance.toFixed(2))}
                      </span>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      step="any"
                      value={displayReviewedQty}
                      onChange={(e) => handleReviewedQtyChange(entry.id, e.target.value)}
                      placeholder={entry.counted_qty !== null ? String(entry.counted_qty) : ""}
                      className="ml-auto h-8 w-24 rounded-lg border border-zinc-700 bg-zinc-800/50 px-2 text-right text-sm text-white outline-none transition-colors duration-150 placeholder:text-zinc-600 focus:border-cyan-500/50"
                    />
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-500">{entry.unit}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="space-y-3 sm:hidden">
        {entries.map((entry) => {
          const localValue = localEdits[entry.id];
          const displayReviewedQty =
            localValue !== undefined ? localValue : entry.reviewed_qty !== null ? String(entry.reviewed_qty) : "";

          return (
            <div key={entry.id} className="space-y-3 rounded-xl border border-zinc-800/60 bg-zinc-900/50 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium leading-tight text-white">{entry.product_name}</p>
                {entry.unit && (
                  <span className="flex-shrink-0 rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-500">
                    {entry.unit}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-600">Expected</p>
                  <p className="text-sm tabular-nums text-zinc-400">{parseFloat(entry.expected_qty.toFixed(2))}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-600">Counted</p>
                  <p className="text-sm tabular-nums text-white">
                    {entry.counted_qty !== null ? entry.counted_qty : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-600">Variance</p>
                  {entry.variance !== null ? (
                    <p className={cn("text-sm font-medium tabular-nums", varianceClass(entry.variance))}>
                      {entry.variance > 0 ? "+" : ""}
                      {parseFloat(entry.variance.toFixed(2))}
                    </p>
                  ) : (
                    <p className="text-sm text-zinc-600">—</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex-shrink-0 text-xs text-zinc-500">Reviewed Qty</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={displayReviewedQty}
                  onChange={(e) => handleReviewedQtyChange(entry.id, e.target.value)}
                  placeholder={entry.counted_qty !== null ? String(entry.counted_qty) : ""}
                  style={{ fontSize: 16 }}
                  className="h-9 flex-1 rounded-lg border border-zinc-700 bg-zinc-800/50 px-2 text-right text-sm text-white outline-none transition-colors duration-150 placeholder:text-zinc-600 focus:border-cyan-500/50"
                />
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={showApproveDialog}
        onOpenChange={setShowApproveDialog}
        title="Approve inventory count?"
        description={`This will update stock quantities at ${session.location_name} based on the counted (or reviewed) values and create stock movement records for ${entries.length} item${entries.length === 1 ? "" : "s"}. This action cannot be undone.`}
        confirmText="Approve"
        isLoading={approveMutation.isPending}
        onConfirm={handleApprove}
      />

      <ReasonDialog
        open={showRejectDialog}
        onOpenChange={setShowRejectDialog}
        title="Reject this count?"
        description="This sends the session back to the counter for a recount. Their existing taps are kept — only what's wrong needs fixing."
        actionLabel="Reject"
        destructive
        isLoading={rejectMutation.isPending}
        placeholder="Explain why this count is being sent back..."
        onConfirm={handleReject}
      />

      <Dialog open={showSuggestedPOsPrompt} onOpenChange={setShowSuggestedPOsPrompt}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/10">
                <ShoppingCart className="h-5 w-5 text-amber-400" />
              </div>
              <DialogTitle>Items Below Minimum Stock</DialogTitle>
            </div>
            <DialogDescription className="pt-1">
              Some items at this location are below their minimum stock levels. Review suggested purchase orders to
              bring them back up to par?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                setShowSuggestedPOsPrompt(false);
                router.push("/count/review");
              }}
              className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSuggestedPOsPrompt(false);
                if (lowStockTarget) {
                  router.push(
                    `/count/suggested-pos?session_id=${lowStockTarget.session_id}&location_id=${lowStockTarget.location_id}`
                  );
                }
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 hover:opacity-90"
            >
              <ShoppingCart className="h-4 w-4" />
              Review Orders
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
