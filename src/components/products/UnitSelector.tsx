"use client";

import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { UnitConversion } from "@/lib/unitConversion";

interface UnitSelectorProps {
  value: string[];
  onChange: (units: string[]) => void;
  conversions: UnitConversion[];
  onConversionsChange: (conversions: UnitConversion[]) => void;
}

const COMMON_UNITS = ["Unit", "Box", "Case", "Pallet", "Kg", "Lbs"];

function OrderableToggle({ checked, onCheckedChange }: { checked: boolean; onCheckedChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onCheckedChange}
      className={cn(
        "relative inline-flex h-4 w-7 flex-shrink-0 items-center rounded-full transition-colors duration-150",
        checked ? "bg-cyan-500/80" : "bg-zinc-700"
      )}
    >
      <span
        className={cn(
          "inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-150",
          checked ? "translate-x-3.5" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

export function UnitSelector({ value, onChange, conversions, onConversionsChange }: UnitSelectorProps) {
  const [customUnit, setCustomUnit] = useState("");
  const [factorInputs, setFactorInputs] = useState<Record<string, string>>({});

  const handleToggleUnit = (unit: string) => {
    const isRemoving = value.includes(unit);
    onChange(isRemoving ? value.filter((u) => u !== unit) : [...value, unit]);

    if (isRemoving) {
      const removedConversion = conversions.find((c) => c.unit_name === unit);
      let updated = conversions.filter((c) => c.unit_name !== unit);
      if (removedConversion?.is_base_unit && updated.length > 0) {
        updated = updated.map((c, i) => (i === 0 ? { ...c, is_base_unit: true, conversion_factor: 1 } : c));
      }
      onConversionsChange(updated);
    } else {
      const isFirstUnit = conversions.length === 0;
      onConversionsChange([
        ...conversions,
        { unit_name: unit, conversion_factor: 1, is_base_unit: isFirstUnit, is_purchasable: true },
      ]);
    }
  };

  const handleAddCustomUnit = () => {
    const trimmed = customUnit.trim();
    if (!trimmed) return;
    if (value.some((u) => u.toLowerCase() === trimmed.toLowerCase())) {
      toast.error(`"${trimmed}" is already added`);
      return;
    }
    onChange([...value, trimmed]);
    const isFirstUnit = conversions.length === 0;
    onConversionsChange([
      ...conversions,
      { unit_name: trimmed, conversion_factor: 1, is_base_unit: isFirstUnit, is_purchasable: true },
    ]);
    setCustomUnit("");
  };

  const handleSetBaseUnit = (unitName: string) => {
    onConversionsChange(
      conversions.map((c) => ({
        ...c,
        is_base_unit: c.unit_name === unitName,
        conversion_factor: c.unit_name === unitName ? 1 : c.conversion_factor,
      }))
    );
  };

  const handleFactorChange = (unitName: string, factor: number) => {
    onConversionsChange(conversions.map((c) => (c.unit_name === unitName ? { ...c, conversion_factor: factor } : c)));
  };

  const handleTogglePurchasable = (unitName: string) => {
    onConversionsChange(
      conversions.map((c) => (c.unit_name === unitName ? { ...c, is_purchasable: !(c.is_purchasable !== false) } : c))
    );
  };

  const baseUnitName = conversions.find((c) => c.is_base_unit)?.unit_name ?? conversions[0]?.unit_name ?? "";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {COMMON_UNITS.map((unit) => (
          <button
            key={unit}
            type="button"
            onClick={() => handleToggleUnit(unit)}
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium transition-colors duration-150",
              value.includes(unit) ? "bg-cyan-500 text-white" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
            )}
          >
            {unit}
          </button>
        ))}
      </div>

      {value.filter((u) => !COMMON_UNITS.includes(u)).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value
            .filter((u) => !COMMON_UNITS.includes(u))
            .map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => handleToggleUnit(unit)}
                className="rounded-md border border-cyan-500 bg-cyan-500 px-2 py-1 text-xs font-medium text-white"
              >
                {unit} ✕
              </button>
            ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={customUnit}
          onChange={(e) => setCustomUnit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddCustomUnit();
            }
          }}
          placeholder="Add custom unit"
          className="h-9 flex-1 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
        />
        <button
          type="button"
          onClick={handleAddCustomUnit}
          className="rounded-lg bg-cyan-500 px-3 py-1 text-sm font-medium text-white transition-colors duration-150 hover:bg-cyan-600"
        >
          Add
        </button>
      </div>

      {conversions.length >= 2 && (
        <div className="space-y-3 pt-1">
          <p className="text-xs font-medium text-zinc-400">Unit Conversions</p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-500">Base unit:</span>
            {conversions.map((c) => (
              <button
                key={c.unit_name}
                type="button"
                onClick={() => handleSetBaseUnit(c.unit_name)}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors duration-150",
                  c.is_base_unit
                    ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-inset ring-cyan-500/40"
                    : "bg-zinc-800 text-zinc-500 hover:text-zinc-300"
                )}
              >
                {c.unit_name}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {conversions.map((conversion) => (
              <div
                key={conversion.unit_name}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-700/50 bg-zinc-800/30 px-4 py-2.5"
              >
                <span className="text-sm text-zinc-500">1</span>
                <span className="text-sm font-medium text-zinc-200">{conversion.unit_name}</span>
                {!conversion.is_base_unit ? (
                  <>
                    <span className="text-sm text-zinc-500">=</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={factorInputs[conversion.unit_name] ?? String(conversion.conversion_factor)}
                      onChange={(e) =>
                        setFactorInputs((prev) => ({ ...prev, [conversion.unit_name]: e.target.value }))
                      }
                      onBlur={() => {
                        const raw = factorInputs[conversion.unit_name];
                        if (raw === undefined) return;
                        const val = parseFloat(raw);
                        if (!isNaN(val) && val > 0) {
                          handleFactorChange(conversion.unit_name, val);
                        }
                        setFactorInputs((prev) => {
                          const next = { ...prev };
                          delete next[conversion.unit_name];
                          return next;
                        });
                      }}
                      className="h-7 w-20 rounded-md border border-zinc-600 bg-zinc-900 px-2 text-center text-sm text-white outline-none focus:border-cyan-500/50"
                    />
                    <span className="text-sm text-zinc-500">{baseUnitName}</span>
                  </>
                ) : (
                  <span className="text-xs text-zinc-500">(base)</span>
                )}
                <span className="mx-1 h-4 w-px bg-zinc-700" />
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <OrderableToggle
                    checked={conversion.is_purchasable !== false}
                    onCheckedChange={() => handleTogglePurchasable(conversion.unit_name)}
                  />
                  <span className="text-[11px] text-zinc-500">Orderable</span>
                </label>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
