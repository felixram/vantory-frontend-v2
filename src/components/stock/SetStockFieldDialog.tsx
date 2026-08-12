"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useStockUnitState } from "@/hooks/useStockUnitState";
import { useStockActions } from "@/hooks/useStockActions";
import { fromBaseUnits } from "@/lib/unitConversion";
import { cn } from "@/lib/utils";

type StockField = "minimumStockLevel" | "parLevel" | "expectedUsage";

interface SetStockFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stock: { id: string; productId: string; productName: string };
  field: StockField;
  label: string;
  /** Current value in base units, or null if unset. */
  currentValue: number | null;
}

const FIELD_COPY: Record<StockField, { title: string; description: string }> = {
  minimumStockLevel: {
    title: "Set Minimum Stock Level",
    description: "Stock at or below this level is flagged as Low.",
  },
  parLevel: {
    title: "Set Par Level",
    description: "The target quantity to keep on hand.",
  },
  expectedUsage: {
    title: "Set Expected Usage",
    description: "Anticipated usage before the next order — factored into the Low threshold.",
  },
};

/**
 * One dialog for absolute-value stock fields — replaces v1's three
 * near-identical SetMinimumLevel/SetParLevel/SetExpectedUsage dialogs
 * (~90% structurally identical boilerplate per this session's research).
 */
export function SetStockFieldDialog({ open, onOpenChange, stock, field, label, currentValue }: SetStockFieldDialogProps) {
  const [value, setValue] = useState("");
  const { setMinimumLevel, setParLevel, setExpectedUsage, isLoading } = useStockActions();

  const { unitName, setUnitName, hasMultipleUnits, conversions } = useStockUnitState({
    productId: stock.productId,
    enabled: open,
  });

  const parsedValue = Number(value);
  const isValid = value.trim() !== "" && Number.isFinite(parsedValue) && parsedValue >= 0;

  const currentValueInUnit =
    currentValue != null && conversions && unitName ? fromBaseUnits(currentValue, conversions, unitName) : currentValue;

  function reset() {
    setValue("");
  }

  function handleOpenChange(next: boolean) {
    if (isLoading) return;
    if (!next) reset();
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (!isValid) return;
    const unit_name = unitName || undefined;
    if (field === "minimumStockLevel") {
      await setMinimumLevel({ stock_id: stock.id, minimumStockLevel: parsedValue, unit_name });
    } else if (field === "parLevel") {
      await setParLevel({ stock_id: stock.id, parLevel: parsedValue, unit_name });
    } else {
      await setExpectedUsage({ stock_id: stock.id, expectedUsage: parsedValue, unit_name });
    }
    reset();
    onOpenChange(false);
  }

  const copy = FIELD_COPY[field];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>
            {stock.productName} — {copy.description}
          </DialogDescription>
        </DialogHeader>

        {currentValueInUnit != null && (
          <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-sm">
            <span className="text-zinc-500">Current {label.toLowerCase()}</span>
            <span className="font-mono tabular-nums text-white">
              {currentValueInUnit} {unitName}
            </span>
          </div>
        )}

        <div className={cn("grid gap-2", hasMultipleUnits ? "grid-cols-2" : "grid-cols-1")}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">{label}</label>
            <input
              type="number"
              min="0"
              step="any"
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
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
            {isLoading ? "Saving..." : "Save"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
