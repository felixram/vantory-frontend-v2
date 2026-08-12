"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Combobox } from "@/components/products/Combobox";
import { useLocations } from "@/hooks/useLocations";
import { useStockActions } from "@/hooks/useStockActions";

interface TransferStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stock: { productId: string; productName: string; location_id: string; qty: number; baseUnitName: string | null };
}

/**
 * Moves quantity between locations for one product — always in base units
 * (transfer.stock has no unit_name conversion support server-side, unlike
 * adjust/setX). Naming note: v1 had two unrelated components both named
 * TransferStockDialog (this one, and a location-deletion stock-evacuation
 * flow under components/locations/). v2 Locations has no such evacuation
 * dialog today (delete just blocks when stock exists) — if one is ever
 * built, it must use a different name than this component.
 */
export function TransferStockDialog({ open, onOpenChange, stock }: TransferStockDialogProps) {
  const [toLocationId, setToLocationId] = useState("");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const { locations, isLoading: isLoadingLocations } = useLocations();
  const { transfer, isLoading } = useStockActions();

  const destinationOptions = locations.filter((l) => l.id !== stock.location_id);
  const parsedQty = Number(qty);
  const isValidQty = Number.isFinite(parsedQty) && parsedQty > 0 && parsedQty <= stock.qty;
  const isValid = Boolean(toLocationId) && isValidQty && reason.trim().length >= 3;

  function reset() {
    setToLocationId("");
    setQty("");
    setReason("");
  }

  function handleOpenChange(next: boolean) {
    if (isLoading) return;
    if (!next) reset();
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (!isValid) return;
    await transfer({
      product_id: stock.productId,
      from_location_id: stock.location_id,
      to_location_id: toLocationId,
      qty: parsedQty,
      reason: reason.trim(),
    });
    reset();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer Stock</DialogTitle>
          <DialogDescription>
            {stock.productName} — {stock.qty} {stock.baseUnitName ?? ""} available
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-300">Destination Location</label>
          <Combobox
            value={toLocationId}
            options={destinationOptions}
            onChange={setToLocationId}
            placeholder="Select a location..."
            isLoading={isLoadingLocations}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-300">Quantity</label>
          <input
            type="number"
            min="0"
            max={stock.qty}
            step="any"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
          />
          {qty.trim() !== "" && !isValidQty && (
            <p className="text-xs text-rose-400">Enter a quantity between 0 and {stock.qty}.</p>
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
            placeholder="Why is this stock being transferred?"
            className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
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
            disabled={isLoading || !isValid}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Transferring..." : "Transfer Stock"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
