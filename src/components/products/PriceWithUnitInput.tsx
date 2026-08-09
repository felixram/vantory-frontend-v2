"use client";

import { useEffect, useRef } from "react";
import { Controller, type Control, type FieldPath, type FieldValues, type UseFormSetValue } from "react-hook-form";
import { Combobox } from "./Combobox";
import { findBaseUnit, type UnitConversion } from "@/lib/unitConversion";

interface PriceWithUnitInputProps<
  TFieldValues extends FieldValues,
  TPriceName extends FieldPath<TFieldValues>,
  TUnitName extends FieldPath<TFieldValues>,
> {
  control: Control<TFieldValues>;
  setValue: UseFormSetValue<TFieldValues>;
  priceName: TPriceName;
  unitName: TUnitName;
  label: string;
  units: string[];
  unitConversions: UnitConversion[];
}

/** A compound input for price with unit selection: [ $24.00 ] per [ Case ▾ ] */
export function PriceWithUnitInput<
  TFieldValues extends FieldValues,
  TPriceName extends FieldPath<TFieldValues>,
  TUnitName extends FieldPath<TFieldValues>,
>({
  control,
  setValue,
  priceName,
  unitName,
  label,
  units,
  unitConversions,
}: PriceWithUnitInputProps<TFieldValues, TPriceName, TUnitName>) {
  const baseUnit = findBaseUnit(unitConversions);
  const defaultUnit = baseUnit?.unit_name || units[0] || "";
  const hasUnits = units.length > 0;
  const unitOptions = units.map((u) => ({ id: u, name: u }));

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-zinc-300">{label}</label>

      <div className="flex items-center gap-2">
        <Controller
          control={control}
          name={priceName}
          render={({ field }) => (
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-500">
                $
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={field.value || ""}
                onChange={(e) => field.onChange(e.target.value === "" ? 0 : parseFloat(e.target.value))}
                onBlur={field.onBlur}
                className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 py-2 pl-7 pr-3 font-mono text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
              />
            </div>
          )}
        />

        {hasUnits && (
          <>
            <span className="flex-shrink-0 text-sm text-zinc-500">per</span>
            <Controller
              control={control}
              name={unitName}
              render={({ field }) => (
                <UnitSyncCombobox
                  value={(field.value as string) || defaultUnit}
                  fieldValue={field.value as string}
                  defaultUnit={defaultUnit}
                  onChange={field.onChange}
                  setValue={setValue}
                  unitName={unitName}
                  units={units}
                  unitOptions={unitOptions}
                />
              )}
            />
          </>
        )}
      </div>
    </div>
  );
}

/** Syncs the form value to the default (base) unit whenever the field is empty or stale. */
function UnitSyncCombobox<TFieldValues extends FieldValues>({
  value,
  fieldValue,
  defaultUnit,
  onChange,
  setValue,
  unitName,
  units,
  unitOptions,
}: {
  value: string;
  fieldValue: string;
  defaultUnit: string;
  onChange: (value: string) => void;
  setValue: UseFormSetValue<TFieldValues>;
  unitName: FieldPath<TFieldValues>;
  units: string[];
  unitOptions: { id: string; name: string }[];
}) {
  const hasSynced = useRef(false);

  useEffect(() => {
    if (!fieldValue && defaultUnit && !hasSynced.current) {
      hasSynced.current = true;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setValue(unitName, defaultUnit as any);
    }
  }, [fieldValue, defaultUnit, setValue, unitName]);

  useEffect(() => {
    if (fieldValue && units.length > 0 && !units.includes(fieldValue)) {
      hasSynced.current = false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setValue(unitName, defaultUnit as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units.join(","), defaultUnit]);

  return (
    <Combobox
      value={value}
      options={unitOptions}
      onChange={onChange}
      disabled={units.length <= 1}
      className="w-28"
      placeholder="Unit"
    />
  );
}
