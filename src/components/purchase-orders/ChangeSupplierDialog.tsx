"use client";

import { useState } from "react";
import { Truck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Combobox } from "@/components/products/Combobox";
import { useSuppliers } from "@/hooks/useSuppliers";
import { usePurchaseOrderActions } from "@/hooks/usePurchaseOrderActions";

interface ChangeSupplierDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purchaseOrderId: string;
  currentSupplierId: string | null;
}

export function ChangeSupplierDialog({ open, onOpenChange, purchaseOrderId, currentSupplierId }: ChangeSupplierDialogProps) {
  const { suppliers } = useSuppliers();
  const { changeSupplier, isLoading } = usePurchaseOrderActions();
  const [supplierId, setSupplierId] = useState(currentSupplierId ?? "");
  const [reason, setReason] = useState("");

  // This card component never unmounts between dialog opens, so a plain
  // useState initializer only ever captures the very first currentSupplierId
  // — reopening after a successful change would otherwise show the
  // pre-change value again instead of the just-saved one. Adjusting state
  // during render (React's documented pattern for this) instead of an
  // effect, which would cause an extra render pass.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setSupplierId(currentSupplierId ?? "");
  }

  const isValid = !!supplierId && supplierId !== currentSupplierId && reason.trim().length >= 3;

  function handleOpenChange(next: boolean) {
    if (isLoading) return;
    if (!next) setReason("");
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (!isValid) return;
    try {
      await changeSupplier(purchaseOrderId, supplierId, reason.trim());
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
              <Truck className="h-5 w-5 text-cyan-400" />
            </div>
            <DialogTitle>Change Supplier</DialogTitle>
          </div>
          <DialogDescription className="pt-1">Pick a new supplier for this purchase order.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-300">Supplier</label>
          <Combobox value={supplierId} options={suppliers} onChange={setSupplierId} placeholder="Select a supplier..." />
        </div>

        <div className="space-y-2">
          <label htmlFor="change-supplier-reason" className="text-sm font-medium text-zinc-300">
            Reason
            <span className="ml-0.5 text-rose-400">*</span>
          </label>
          <textarea
            id="change-supplier-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is the supplier changing?"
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
