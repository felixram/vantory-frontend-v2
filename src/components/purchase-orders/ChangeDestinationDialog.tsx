"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Combobox } from "@/components/products/Combobox";
import { useLocations } from "@/hooks/useLocations";
import { usePurchaseOrderActions } from "@/hooks/usePurchaseOrderActions";

interface ChangeDestinationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purchaseOrderId: string;
  currentLocationId: string | null;
}

export function ChangeDestinationDialog({ open, onOpenChange, purchaseOrderId, currentLocationId }: ChangeDestinationDialogProps) {
  const { locations } = useLocations();
  const { changeDestination, isLoading } = usePurchaseOrderActions();
  const [locationId, setLocationId] = useState(currentLocationId ?? "");
  const [reason, setReason] = useState("");

  // This card component never unmounts between dialog opens, so a plain
  // useState initializer only ever captures the very first currentLocationId
  // — reopening after a successful change would otherwise show the
  // pre-change value again instead of the just-saved one. Adjusting state
  // during render (React's documented pattern for this) instead of an
  // effect, which would cause an extra render pass.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setLocationId(currentLocationId ?? "");
  }

  const isValid = !!locationId && locationId !== currentLocationId && reason.trim().length >= 3;

  function handleOpenChange(next: boolean) {
    if (isLoading) return;
    if (!next) setReason("");
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (!isValid) return;
    try {
      await changeDestination(purchaseOrderId, locationId, reason.trim());
      handleOpenChange(false);
    } catch {
      // onError in usePurchaseOrderActions already toasted the reason
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
              <Building2 className="h-5 w-5 text-cyan-400" />
            </div>
            <DialogTitle>Change Delivery Location</DialogTitle>
          </div>
          <DialogDescription className="pt-1">Pick a new destination location for this purchase order.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-300">Location</label>
          <Combobox value={locationId} options={locations} onChange={setLocationId} placeholder="Select a location..." />
        </div>

        <div className="space-y-2">
          <label htmlFor="change-destination-reason" className="text-sm font-medium text-zinc-300">
            Reason
            <span className="ml-0.5 text-rose-400">*</span>
          </label>
          <textarea
            id="change-destination-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is the destination changing?"
            disabled={isLoading}
            className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            disabled={isLoading}
            className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!isValid || isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Saving...
              </>
            ) : (
              "Save"
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
