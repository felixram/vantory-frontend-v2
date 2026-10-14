"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Plus, X, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LocalEntry } from "@/lib/inventoryCountDB";
import { findBaseUnit, findUnit, tryGetFactor } from "@/lib/unitConversion";

interface TallyCardProps {
  entry: LocalEntry;
  onCount: (entryId: string, newQty: number, unit: string | null) => void;
  onSetPartial: (entryId: string, isPartial: boolean) => void;
}

interface UnitRow {
  unit: string;
  qty: number;
  factor: number;
}

export function TallyCard({ entry, onCount, onSetPartial }: TallyCardProps) {
  const counted = entry.counted_qty !== null;
  const displayQty = entry.counted_qty ?? 0;

  // Local string state lets the user clear the field while typing
  const [inputValue, setInputValue] = useState(String(displayQty));
  const isFocused = useRef(false);

  // Selected unit: initialised from entry (server-provided default)
  const [selectedUnit, setSelectedUnit] = useState(entry.unit ?? entry.available_units[0] ?? null);

  // Mixed-unit mode
  const [mixedMode, setMixedMode] = useState(false);
  const [unitRows, setUnitRows] = useState<UnitRow[]>([]);

  // Unit conversion context
  const selectedConversion =
    entry.unit_conversions && selectedUnit ? findUnit(entry.unit_conversions, selectedUnit) : undefined;
  const baseUnitConversion = entry.unit_conversions ? findBaseUnit(entry.unit_conversions) : undefined;
  const conversionFactor = selectedConversion?.conversion_factor ?? 1;
  const isBaseUnit = selectedConversion?.is_base_unit ?? true;
  const baseUnitName = baseUnitConversion?.unit_name;

  const hasMultipleUnits = entry.available_units.length > 1;

  // Helper: get conversion factor for a unit (fallback to 1 if not found)
  const getUnitFactor = useCallback(
    (unitName: string) => {
      return tryGetFactor(entry.unit_conversions, unitName) ?? 1;
    },
    [entry.unit_conversions],
  );

  // Compute total base units from mixed rows
  const computeMixedTotal = useCallback((rows: UnitRow[]) => {
    return rows.reduce((sum, row) => sum + row.qty * row.factor, 0);
  }, []);

  // Submit mixed-mode total to parent
  const submitMixedTotal = useCallback(
    (rows: UnitRow[]) => {
      const total = rows.reduce((sum, row) => sum + row.qty * row.factor, 0);
      // Submit as base units with no specific unit (backend stores raw base value)
      const baseUnit = baseUnitConversion?.unit_name ?? null;
      onCount(entry.id, total, baseUnit);
    },
    [baseUnitConversion, entry.id, onCount],
  );

  // Sync external changes (e.g. +/- buttons) into the input only when not focused
  useEffect(() => {
    if (!isFocused.current && !mixedMode) {
      setInputValue(String(displayQty));
    }
  }, [displayQty, mixedMode]);

  const handleDecrement = () => {
    const newQty = Math.max(0, displayQty - 1);
    onCount(entry.id, newQty, selectedUnit);
  };

  const handleIncrement = () => {
    onCount(entry.id, displayQty + 1, selectedUnit);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const commitInput = () => {
    const val = parseFloat(inputValue);
    if (!isNaN(val) && val >= 0) {
      onCount(entry.id, val, selectedUnit);
    } else {
      setInputValue(String(displayQty));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
    if (/[a-zA-Z]/.test(e.key) && e.key.length === 1) {
      e.preventDefault();
    }
  };

  const handleUnitSelect = (unit: string) => {
    setSelectedUnit(unit);
    if (entry.counted_qty !== null) {
      onCount(entry.id, entry.counted_qty, unit);
    }
  };

  // Enter mixed-unit mode — preserve previous row quantities if available
  const enterMixedMode = () => {
    if (unitRows.length > 0) {
      // Re-entering: keep existing row values
      setMixedMode(true);
      return;
    }
    const initialRows: UnitRow[] = entry.available_units.map((u) => ({
      unit: u,
      qty: 0,
      factor: getUnitFactor(u),
    }));
    setUnitRows(initialRows);
    setMixedMode(true);
  };

  // Exit mixed-unit mode — keep row state so values persist on re-entry
  const exitMixedMode = () => {
    setMixedMode(false);
  };

  // Update a row's qty in mixed mode
  const updateMixedRow = (index: number, newQty: number) => {
    const updated = unitRows.map((row, i) => (i === index ? { ...row, qty: Math.max(0, newQty) } : row));
    setUnitRows(updated);
    submitMixedTotal(updated);
  };

  const statusBorder = entry.is_partial
    ? "border-amber-500/30 bg-amber-500/[0.05]"
    : counted
      ? "border-emerald-500/30 bg-emerald-500/[0.05]"
      : "border-zinc-800 bg-zinc-900/50";

  return (
    <div className={cn("relative flex flex-col gap-4 rounded-2xl border p-5 transition-all duration-300", statusBorder)}>
      {/* Status badge */}
      {entry.is_partial ? (
        <div className="absolute right-4 top-4 flex h-6 items-center gap-1 rounded-full bg-amber-500/20 px-2.5">
          <AlertTriangle className="h-3 w-3 text-amber-400" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">Partial</span>
        </div>
      ) : (
        counted && (
          <div className="absolute right-4 top-4 flex h-6 items-center rounded-full bg-emerald-500/20 px-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">Counted</span>
          </div>
        )
      )}

      {/* Product info */}
      <div className="pr-20">
        <p className="text-base font-semibold leading-tight text-white">{entry.product_name}</p>
        {entry.product_sku && <p className="mt-0.5 font-mono text-xs text-zinc-500">{entry.product_sku}</p>}
        <p className="mt-1.5 text-xs text-zinc-600">
          Expected: <span className="text-zinc-400">{entry.expected_qty}</span>
          {(baseUnitName || entry.unit) && <span className="ml-1 text-zinc-600">{baseUnitName || entry.unit}</span>}
        </p>
        {!isBaseUnit && !mixedMode && conversionFactor > 1 && baseUnitName && (
          <p className="text-[10px] text-zinc-600">
            1 {selectedUnit} = {conversionFactor} {baseUnitName}
          </p>
        )}
      </div>

      {/* Unit selector — only shown when product has multiple units and NOT in mixed mode */}
      {hasMultipleUnits && !mixedMode && (
        <div className="flex flex-wrap items-center gap-1.5">
          {entry.available_units.map((u) => (
            <button
              key={u}
              onClick={() => handleUnitSelect(u)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors touch-manipulation",
                selectedUnit === u
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40"
                  : "bg-zinc-800 text-zinc-500 hover:text-zinc-300",
              )}
            >
              {u}
            </button>
          ))}
          <button
            onClick={enterMixedMode}
            className="flex items-center gap-1 rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-700 hover:text-zinc-300 touch-manipulation"
            title="Count in multiple units"
          >
            <Plus className="h-3 w-3" />
            Mix
          </button>
        </div>
      )}

      {/* Mixed-unit mode header */}
      {mixedMode && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-cyan-400">Mixed units</span>
          <button
            onClick={exitMixedMode}
            className="flex items-center gap-1 rounded-full bg-zinc-800 px-2.5 py-1 text-xs text-zinc-500 transition-colors hover:bg-zinc-700 hover:text-zinc-300 touch-manipulation"
          >
            <X className="h-3 w-3" />
            Single unit
          </button>
        </div>
      )}

      {/* Mixed-unit rows */}
      {mixedMode ? (
        <div className="flex flex-col gap-2.5">
          {unitRows.map((row, idx) => (
            <MixedUnitRow key={row.unit} row={row} onUpdate={(newQty) => updateMixedRow(idx, newQty)} />
          ))}

          {/* Total in base units */}
          <div className="mt-1 flex items-center justify-center gap-2 rounded-lg border border-zinc-700/50 bg-zinc-800/30 px-3 py-2">
            <span className="text-xs text-zinc-500">Total:</span>
            <span
              className={cn(
                "text-lg font-bold tabular-nums",
                computeMixedTotal(unitRows) > 0 ? "text-emerald-400" : "text-white",
              )}
            >
              {computeMixedTotal(unitRows)}
            </span>
            {baseUnitName && <span className="text-xs text-zinc-500">{baseUnitName}</span>}
          </div>
        </div>
      ) : (
        /* Single-unit tally controls */
        <div className="flex items-center gap-3">
          {/* Decrement */}
          <button
            onClick={handleDecrement}
            disabled={displayQty <= 0 && !counted}
            className={cn(
              "flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-xl text-3xl font-light transition-all duration-150 active:scale-95",
              "bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white",
              "disabled:opacity-30 disabled:cursor-not-allowed",
              "touch-manipulation select-none",
            )}
            aria-label="Decrease count"
          >
            −
          </button>

          {/* Count display & direct input */}
          <div className="flex flex-1 flex-col items-center gap-1">
            <div
              className={cn(
                "text-5xl font-bold tabular-nums transition-colors duration-200",
                entry.is_partial ? "text-amber-400" : counted ? "text-emerald-400" : "text-white",
              )}
            >
              {displayQty}
            </div>
            {!isBaseUnit && conversionFactor > 1 && baseUnitName && counted && (
              <p className="text-[10px] text-zinc-500 text-center">
                = {displayQty * conversionFactor} {baseUnitName}
              </p>
            )}
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={inputValue}
              onChange={handleInputChange}
              onFocus={() => {
                isFocused.current = true;
              }}
              onBlur={() => {
                isFocused.current = false;
                commitInput();
              }}
              onKeyDown={handleKeyDown}
              className={cn(
                "w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-1.5 text-center text-sm text-zinc-300",
                "focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/30",
                "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
              )}
              style={{ fontSize: 16 }}
              aria-label="Enter count directly"
            />
          </div>

          {/* Increment */}
          <button
            onClick={handleIncrement}
            className={cn(
              "flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-xl text-3xl font-light transition-all duration-150 active:scale-95",
              "bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 hover:text-cyan-300",
              "touch-manipulation select-none",
            )}
            aria-label="Increase count"
          >
            +
          </button>
        </div>
      )}

      {/* "Not done yet" toggle — only meaningful once there's a provisional
          number on the card (tapping this before counting anything is a
          no-op either way). Pure tap, no typing — this is the one new
          interaction: flag the item instead of guessing whether a number
          is final. */}
      {counted && !mixedMode && (
        <button
          onClick={() => onSetPartial(entry.id, !entry.is_partial)}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition-colors touch-manipulation",
            entry.is_partial
              ? "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
              : "bg-zinc-800 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300",
          )}
        >
          {entry.is_partial ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark fully counted
            </>
          ) : (
            <>
              <AlertTriangle className="h-3.5 w-3.5" />
              Not done yet — more to count
            </>
          )}
        </button>
      )}
    </div>
  );
}

/** Compact row for a single unit in mixed mode */
function MixedUnitRow({ row, onUpdate }: { row: UnitRow; onUpdate: (qty: number) => void }) {
  const [localValue, setLocalValue] = useState(String(row.qty));
  const isFocused = useRef(false);

  useEffect(() => {
    if (!isFocused.current) {
      setLocalValue(String(row.qty));
    }
  }, [row.qty]);

  const commitValue = () => {
    const val = parseFloat(localValue);
    if (!isNaN(val) && val >= 0) {
      onUpdate(val);
    } else {
      setLocalValue(String(row.qty));
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2">
      {/* Unit label */}
      <span className="min-w-[60px] text-xs font-medium text-zinc-300">{row.unit}</span>
      {row.factor > 1 && <span className="text-[10px] text-zinc-600">&times;{row.factor}</span>}

      <div className="ml-auto flex items-center gap-1.5">
        {/* Decrement */}
        <button
          onClick={() => onUpdate(Math.max(0, row.qty - 1))}
          disabled={row.qty <= 0}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg text-lg font-light transition-all active:scale-95",
            "bg-zinc-800 text-zinc-300 hover:bg-zinc-700",
            "disabled:opacity-30 disabled:cursor-not-allowed",
            "touch-manipulation select-none",
          )}
        >
          −
        </button>

        {/* Qty input */}
        <input
          type="number"
          inputMode="decimal"
          min={0}
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onFocus={() => {
            isFocused.current = true;
          }}
          onBlur={() => {
            isFocused.current = false;
            commitValue();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (/[a-zA-Z]/.test(e.key) && e.key.length === 1) e.preventDefault();
          }}
          className={cn(
            "w-16 rounded-lg border border-zinc-700 bg-zinc-800/50 px-2 py-1.5 text-center text-sm font-semibold tabular-nums text-white",
            "focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/30",
            "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
          )}
          style={{ fontSize: 16 }}
        />

        {/* Increment */}
        <button
          onClick={() => onUpdate(row.qty + 1)}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg text-lg font-light transition-all active:scale-95",
            "bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30",
            "touch-manipulation select-none",
          )}
        >
          +
        </button>
      </div>
    </div>
  );
}
