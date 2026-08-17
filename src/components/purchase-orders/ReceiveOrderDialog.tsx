"use client";

import { useState } from "react";
import { PackageCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { usePurchaseOrderActions } from "@/hooks/usePurchaseOrderActions";
import type { PurchaseOrderItem } from "@/types/purchaseOrder";

interface ReceiveOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purchaseOrderId: string;
  items: PurchaseOrderItem[];
}

interface ReceiveDraft {
  qty: string;
  notes: string;
}

function buildInitialDrafts(items: PurchaseOrderItem[]): Record<string, ReceiveDraft> {
  const drafts: Record<string, ReceiveDraft> = {};
  for (const item of items) {
    // received_qty is now a running cumulative total (accumulated across
    // possibly multiple receiving events), so the input represents "how
    // much are you receiving right now" — prefill with what's still
    // outstanding, not the already-received amount.
    const remaining = item.qty - (item.received_qty ?? 0);
    drafts[item.id] = { qty: String(Math.max(remaining, 0)), notes: item.received_notes ?? "" };
  }
  return drafts;
}

/**
 * Custom dialog (not ReasonDialog) — receiving needs a per-item quantity +
 * notes grid, not a single free-text reason. Uses the raw Dialog primitive.
 */
export function ReceiveOrderDialog({ open, onOpenChange, purchaseOrderId, items }: ReceiveOrderDialogProps) {
  const { markReceived, isLoading } = usePurchaseOrderActions();
  const [drafts, setDrafts] = useState<Record<string, ReceiveDraft>>(() => buildInitialDrafts(items));
  const [reason, setReason] = useState("");

  // Re-seed drafts each time the dialog transitions to open (not on every
  // parent re-render) so a previous edit session doesn't leak into the next
  // open. Adjusting state during render (React's documented pattern for
  // "reset state when a prop changes") instead of an effect avoids an extra
  // commit/cascading render.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setDrafts(buildInitialDrafts(items));
      setReason("");
    }
  }

  function updateDraft(itemId: string, patch: Partial<ReceiveDraft>) {
    setDrafts((prev) => ({ ...prev, [itemId]: { ...prev[itemId], ...patch } }));
  }

  function remainingQty(item: PurchaseOrderItem) {
    return Math.max(item.qty - (item.received_qty ?? 0), 0);
  }

  const hasDiscrepancy = items.some((item) => {
    const parsed = Number(drafts[item.id]?.qty);
    return Number.isFinite(parsed) && parsed !== remainingQty(item);
  });

  async function handleSubmit() {
    const receivedItems = items.map((item) => {
      const draftQty = Number(drafts[item.id]?.qty);
      return {
        itemId: item.id,
        receivedQty: Number.isFinite(draftQty) ? draftQty : remainingQty(item),
        notes: drafts[item.id]?.notes ? drafts[item.id]!.notes : undefined,
      };
    });

    try {
      await markReceived(purchaseOrderId, reason, receivedItems);
      onOpenChange(false);
    } catch {
      // hook already toasted the failure reason
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isLoading && onOpenChange(next)}>
      <DialogContent className="max-w-2xl">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
              <PackageCheck className="h-5 w-5 text-cyan-400" />
            </div>
            <DialogTitle>Receive Order</DialogTitle>
          </div>
          <DialogDescription className="pt-1">
            Confirm the quantity actually received for each item. Stock updates at the destination location.
          </DialogDescription>
        </DialogHeader>

        {items.length === 0 ? (
          <p className="text-sm text-zinc-500">This purchase order has no items to receive.</p>
        ) : (
          <div className="max-h-80 overflow-y-auto rounded-xl border border-zinc-800">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/60 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  <th className="px-3 py-2">Product</th>
                  <th className="w-24 px-3 py-2">Expected</th>
                  <th className="w-28 px-3 py-2">Receiving now</th>
                  <th className="px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 text-zinc-200">{item.product?.name ?? "Unknown product"}</td>
                    <td className="px-3 py-2 tabular-nums text-zinc-400">
                      {item.qty} {item.unit}
                      {(item.received_qty ?? 0) > 0 && (
                        <div className="mt-0.5 text-xs text-cyan-500">Already received: {item.received_qty}</div>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        disabled={isLoading}
                        value={drafts[item.id]?.qty ?? ""}
                        onChange={(e) => updateDraft(item.id, { qty: e.target.value })}
                        className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        placeholder="Optional"
                        disabled={isLoading}
                        value={drafts[item.id]?.notes ?? ""}
                        onChange={(e) => updateDraft(item.id, { notes: e.target.value })}
                        className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="receive-reason" className="text-sm font-medium text-zinc-300">
            Reason{" "}
            {hasDiscrepancy && (
              <span className="font-normal text-zinc-500">(recommended — quantities differ from expected)</span>
            )}
          </label>
          <textarea
            id="receive-reason"
            rows={2}
            value={reason}
            disabled={isLoading}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain any discrepancies..."
            className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading || items.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Processing...
              </>
            ) : (
              "Confirm Receipt"
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
