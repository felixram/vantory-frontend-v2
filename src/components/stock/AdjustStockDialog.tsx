"use client";

import { useEffect, useState } from "react";
import { Plus, Minus, ChevronDown, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Combobox } from "@/components/products/Combobox";
import { useStockUnitState } from "@/hooks/useStockUnitState";
import { useStockActions } from "@/hooks/useStockActions";
import { useStockMovements } from "@/hooks/useStockMovements";
import { useAuth } from "@/hooks/useAuth";
import { toBaseUnits, fromBaseUnits } from "@/lib/unitConversion";
import {
  STOCK_ADJUSTMENT_REASON,
  STOCK_ADJUSTMENT_REASON_LABELS,
  STOCK_ADJUSTMENT_REASON_VALUES,
  type StockAdjustmentReason,
} from "@/lib/stockAdjustmentReason";
import { cn } from "@/lib/utils";

interface AdjustStockDialogStock {
  id: string;
  productId: string;
  productName: string;
  /** On-hand, base units. */
  qty: number;
  locationId: string | null;
  locationName: string | null;
  baseUnitName: string | null;
  /** Base units, or null if unset. */
  minimumStockLevel: number | null;
  parLevel: number | null;
}

interface AdjustStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stock: AdjustStockDialogStock;
  /** "set" opens on the count-correction mode; default is the +/- delta mode. */
  defaultMode?: "set" | "delta";
  defaultReasonCode?: StockAdjustmentReason;
}

const REASON_OPTIONS = STOCK_ADJUSTMENT_REASON_VALUES.map((code) => ({
  id: code,
  name: STOCK_ADJUSTMENT_REASON_LABELS[code],
}));

/** Trim to <=6 dp and drop trailing zeros. */
function fmt(n: number): string {
  return Number.isFinite(n) ? String(Number(n.toFixed(6))) : "";
}

/** Relative +/- change or absolute "set to X"; structured reason required. */
export function AdjustStockDialog({
  open,
  onOpenChange,
  stock,
  defaultMode = "delta",
  defaultReasonCode = STOCK_ADJUSTMENT_REASON.physical_count,
}: AdjustStockDialogProps) {
  const { isElevated } = useAuth();
  const { adjust, isLoading } = useStockActions();
  const { unitName, setUnitName, hasMultipleUnits, conversions } = useStockUnitState({
    productId: stock.productId,
    enabled: open,
  });

  const [mode, setMode] = useState<"set" | "delta">(defaultMode);
  const [direction, setDirection] = useState<"increase" | "decrease">("increase");
  const [setValue, setSetValue] = useState("");
  const [magnitude, setMagnitude] = useState("");
  const [reasonCode, setReasonCode] = useState<StockAdjustmentReason>(defaultReasonCode);
  const [note, setNote] = useState("");
  const [confirmArmed, setConfirmArmed] = useState(false);
  const [showRecent, setShowRecent] = useState(false);

  const toBase = (v: number) => (conversions && unitName ? toBaseUnits(v, conversions, unitName) : v);
  const currentInUnit = conversions && unitName ? fromBaseUnits(stock.qty, conversions, unitName) : stock.qty;
  const displayUnit = unitName || stock.baseUnitName || "";

  // Re-seed the "set to" field with the current qty whenever the dialog
  // opens, the mode switches to "set", or the unit changes.
  useEffect(() => {
    if (!open) return;
    setConfirmArmed(false);
    if (mode === "set") setSetValue(fmt(currentInUnit));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, unitName, conversions]);

  const { movements } = useStockMovements({
    product_id: stock.productId,
    location_id: stock.locationId ?? undefined,
    limit: 3,
    enabled: open && isElevated && showRecent && !!stock.locationId,
  });

  const parsedTarget = Number(setValue);
  const parsedMag = Number(magnitude);
  const setValid = setValue.trim() !== "" && Number.isFinite(parsedTarget) && parsedTarget >= 0;
  const deltaValid = Number.isFinite(parsedMag) && parsedMag > 0;
  const signedMag = direction === "increase" ? parsedMag : -parsedMag;

  const newInUnit = mode === "set" ? parsedTarget : currentInUnit + signedMag;
  const changeInUnit = newInUnit - currentInUnit;
  const goesNegative = (mode === "set" ? setValid : deltaValid) && newInUnit < -1e-9;

  const noteRequired = reasonCode === STOCK_ADJUSTMENT_REASON.other;
  const noteMissing = noteRequired && note.trim() === "";

  const isValid = (mode === "set" ? setValid : deltaValid) && !goesNegative && !noteMissing;

  const changeBase = toBase(newInUnit) - stock.qty;
  const bigSwing = isValid && stock.qty > 0 && Math.abs(changeBase) >= Math.max(stock.qty * 0.5, 100);
  const swingPct = stock.qty > 0 ? Math.round((changeBase / stock.qty) * 100) : 0;

  function reset() {
    setMode(defaultMode);
    setDirection("increase");
    setSetValue("");
    setMagnitude("");
    setReasonCode(defaultReasonCode);
    setNote("");
    setConfirmArmed(false);
    setShowRecent(false);
  }

  function handleOpenChange(next: boolean) {
    if (isLoading) return;
    if (!next) reset();
    onOpenChange(next);
  }

  function disarm() {
    if (confirmArmed) setConfirmArmed(false);
  }

  async function handleConfirm() {
    if (!isValid || isLoading) return;
    if (bigSwing && !confirmArmed) {
      setConfirmArmed(true);
      return;
    }
    const unit_name = unitName || undefined;
    const trimmedNote = note.trim() || undefined;
    if (mode === "set") {
      await adjust({ stock_id: stock.id, mode: "set", target_qty: parsedTarget, reason_code: reasonCode, note: trimmedNote, unit_name });
    } else {
      await adjust({ stock_id: stock.id, mode: "delta", change_qty: signedMag, reason_code: reasonCode, note: trimmedNote, unit_name });
    }
    reset();
    onOpenChange(false);
  }

  const primaryLabel = confirmArmed
    ? `This changes on-hand by ${swingPct > 0 ? "+" : ""}${swingPct}% — confirm`
    : isLoading
      ? "Saving…"
      : mode === "set"
        ? "Set stock"
        : "Apply change";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-md"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT" && isValid) {
            e.preventDefault();
            handleConfirm();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Adjust stock</DialogTitle>
          <DialogDescription>
            {stock.productName}
            {stock.locationName ? ` · ${stock.locationName}` : ""}
          </DialogDescription>
        </DialogHeader>

        {/* Context */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-zinc-500">On hand</span>
            <span className="font-mono text-lg tabular-nums text-white">
              {fmt(currentInUnit)} <span className="text-sm text-zinc-500">{displayUnit}</span>
            </span>
          </div>
          {(stock.minimumStockLevel != null || stock.parLevel != null) && (
            <div className="mt-1.5 flex gap-2 text-[11px] text-zinc-600">
              {stock.minimumStockLevel != null && (
                <span>Min {fmt(conversions && unitName ? fromBaseUnits(stock.minimumStockLevel, conversions, unitName) : stock.minimumStockLevel)}</span>
              )}
              {stock.parLevel != null && (
                <span>Par {fmt(conversions && unitName ? fromBaseUnits(stock.parLevel, conversions, unitName) : stock.parLevel)}</span>
              )}
            </div>
          )}

          {isElevated && stock.locationId && (
            <>
              <button
                type="button"
                onClick={() => setShowRecent((v) => !v)}
                className="mt-2 flex items-center gap-1 text-[11px] text-zinc-500 transition-colors hover:text-zinc-300"
              >
                {showRecent ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                Recent movements
              </button>
              {showRecent && (
                <div className="mt-1.5 space-y-1 border-t border-zinc-800 pt-1.5">
                  {movements.length === 0 ? (
                    <p className="text-[11px] text-zinc-600">No recent movements.</p>
                  ) : (
                    movements.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate text-zinc-500">
                          {m.movement_type ?? "—"}
                          {m.reason ? ` · ${m.reason}` : ""}
                        </span>
                        <span className={cn("shrink-0 font-mono tabular-nums", m.change_qty >= 0 ? "text-emerald-400" : "text-rose-400")}>
                          {m.change_qty >= 0 ? "+" : ""}
                          {m.change_qty}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Mode */}
        <div className="grid grid-cols-2 gap-2">
          {(["set", "delta"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                disarm();
              }}
              className={cn(
                "rounded-xl border px-4 py-2 text-sm font-medium transition-colors duration-150",
                mode === m
                  ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800/60"
              )}
            >
              {m === "set" ? "Set to" : "Add / Remove"}
            </button>
          ))}
        </div>

        {mode === "delta" && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDirection("increase");
                disarm();
              }}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors duration-150",
                direction === "increase"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800/60"
              )}
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setDirection("decrease");
                disarm();
              }}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors duration-150",
                direction === "decrease"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
                  : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800/60"
              )}
            >
              <Minus className="h-4 w-4" />
              Remove
            </button>
          </div>
        )}

        {/* Quantity + unit */}
        <div className={cn("grid gap-2", hasMultipleUnits ? "grid-cols-2" : "grid-cols-1")}>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">
              {mode === "set" ? "New on-hand quantity" : "Quantity"}
            </label>
            <input
              type="number"
              min="0"
              step="any"
              autoFocus
              value={mode === "set" ? setValue : magnitude}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                mode === "set" ? setSetValue(e.target.value) : setMagnitude(e.target.value);
                disarm();
              }}
              className={cn(
                "h-10 w-full rounded-xl border bg-zinc-900/50 px-3.5 text-sm text-white outline-none transition-colors duration-150",
                goesNegative ? "border-rose-500/60 focus:border-rose-500" : "border-zinc-800 focus:border-cyan-500/50"
              )}
            />
          </div>
          {hasMultipleUnits && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-300">Unit</label>
              <Combobox
                value={unitName}
                options={(conversions ?? []).map((c) => ({ id: c.unit_name, name: c.unit_name }))}
                onChange={(v) => {
                  setUnitName(v);
                  disarm();
                }}
              />
            </div>
          )}
        </div>

        {goesNegative && (
          <p className="text-xs text-rose-400">
            Can’t go below 0 — on hand is {fmt(currentInUnit)} {displayUnit}.
          </p>
        )}

        {/* Reason */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-300">
            Reason<span className="ml-0.5 text-rose-400">*</span>
          </label>
          <Combobox value={reasonCode} options={REASON_OPTIONS} onChange={(v) => setReasonCode(v as StockAdjustmentReason)} />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={noteRequired ? "Note (required)" : "Optional note"}
            className={cn(
              "h-10 w-full rounded-xl border bg-zinc-900/50 px-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150",
              noteMissing ? "border-rose-500/60 focus:border-rose-500" : "border-zinc-800 focus:border-cyan-500/50"
            )}
          />
        </div>

        {/* Result preview */}
        {(mode === "set" ? setValid : deltaValid) && !goesNegative && (
          <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 text-sm">
            <span className="text-zinc-500">Result</span>
            <span className="font-mono tabular-nums text-white">
              {fmt(currentInUnit)} → {fmt(newInUnit)} {displayUnit}
              <span className={cn("ml-2", changeInUnit >= 0 ? "text-emerald-400" : "text-rose-400")}>
                ({changeInUnit >= 0 ? "+" : ""}
                {fmt(changeInUnit)})
              </span>
            </span>
          </div>
        )}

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
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50",
              confirmArmed
                ? "bg-gradient-to-r from-amber-500 to-amber-600 shadow-amber-500/20"
                : "bg-gradient-to-r from-cyan-500 to-cyan-600 shadow-cyan-500/20"
            )}
          >
            {primaryLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
