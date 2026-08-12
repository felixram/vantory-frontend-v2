"use client";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useStockUnitState } from "@/hooks/useStockUnitState";
import { useStockActions } from "@/hooks/useStockActions";
import { toBaseUnits, fromBaseUnits } from "@/lib/unitConversion";
import { cn } from "@/lib/utils";

interface AdjustStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stock: { id: string; qty: number; productId: string; productName: string };
}

/** Relative (+/-) quantity change, required reason. Absolute "set to X" is SetStockFieldDialog instead — the two have genuinely different semantics (delta vs. absolute), not just cosmetic differences, so they stay separate dialogs. */
export function AdjustStockDialog({ open, onOpenChange, stock }: AdjustStockDialogProps) {
  const [direction, setDirection] = useState<"increase" | "decrease">("increase");
  const [magnitude, setMagnitude] = useState("");
  const [reason, setReason] = useState("");
  const { adjust, isLoading } = useStockActions();

  const { unitName, setUnitName, hasMultipleUnits, conversions } = useStockUnitState({
    productId: stock.productId,
    enabled: open,
  });

  const parsedMagnitude = Number(magnitude);
  const isValidMagnitude = Number.isFinite(parsedMagnitude) && parsedMagnitude > 0;
  const isValid = isValidMagnitude && reason.trim().length >= 3;

  const currentQtyInUnit = conversions && unitName ? fromBaseUnits(stock.qty, conversions, unitName) : stock.qty;
  const signedMagnitude = direction === "increase" ? parsedMagnitude : -parsedMagnitude;
  const newQtyInUnit = isValidMagnitude ? currentQtyInUnit + signedMagnitude : currentQtyInUnit;

  function reset() {
    setDirection("increase");
    setMagnitude("");
    setReason("");
  }

  function handleOpenChange(next: boolean) {
    if (isLoading) return;
    if (!next) reset();
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (!isValid) return;
    const baseChangeQty =
      conversions && unitName ? toBaseUnits(signedMagnitude, conversions, unitName) : signedMagnitude;
    await adjust({
      stock_id: stock.id,
      change_qty: baseChangeQty,
      reason: reason.trim(),
      unit_name: unitName || undefined,
    });
    reset();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust Stock</DialogTitle>
          <DialogDescription>{stock.productName}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setDirection("increase")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors duration-150",
              direction === "increase"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800/60"
            )}
          >
            <Plus className="h-4 w-4" />
            Increase
          </button>
          <button
            type="button"
            onClick={() => setDirection("decrease")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors duration-150",
              direction === "decrease"
                ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
                : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800/60"
            )}
          >
            <Minus className="h-4 w-4" />
            Decrease
          </button>
        </div>

        <div className={cn("grid gap-2", hasMultipleUnits ? "grid-cols-2" : "grid-cols-1")}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Quantity</label>
            <input
              type="number"
              min="0"
              step="any"
              value={magnitude}
              onChange={(e) => setMagnitude(e.target.value)}
              className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
            />
          </div>
          {hasMultipleUnits && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Unit</label>
              <select
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
              >
                {conversions?.map((c) => (
                  <option key={c.unit_name} value={c.unit_name}>
                    {c.unit_name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-300">
            Reason
            <span className="ml-0.5 text-rose-400">*</span>
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this stock being adjusted?"
            className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
          />
        </div>

        {isValidMagnitude && (
          <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-sm">
            <span className="text-zinc-500">New quantity</span>
            <span className="font-mono tabular-nums text-white">
              {newQtyInUnit} {unitName}
            </span>
          </div>
        )}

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
            onClick={handleConfirm}
            disabled={isLoading || !isValid}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Adjusting..." : "Adjust Stock"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
