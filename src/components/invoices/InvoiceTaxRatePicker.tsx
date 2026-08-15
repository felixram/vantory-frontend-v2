"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { useTaxRates } from "@/hooks/useTaxRates";
import { TaxRateFormDialog } from "@/components/tax-rates/TaxRateFormDialog";
import { cn } from "@/lib/utils";

interface InvoiceTaxRatePickerProps {
  /** Currently matched/confirmed tax rate id, or null if unresolved. */
  value: string | null;
  /** Display label for `value` (e.g. "NYC Tax (8%)"), when a rate is selected. */
  selectedLabel?: string | null;
  /** The rate implied by this line's tax_amount/line_total — used to flag a mismatch and to prefill "create new". Null when not computable. */
  computedRate: number | null;
  onChange: (taxRateId: string | null) => void;
  /** Renders a "Mark as non-taxable" row at the bottom of the dropdown — the taxable/non-taxable toggle lives here instead of a separate badge since this picker already owns the click target. */
  onMarkNonTaxable?: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Compact picker for an invoice line's tax rate, mirroring
 * InvoiceProductPicker's dropdown shell. Unlike that one, the option list is
 * small and already loaded (useTaxRates), so there's no server search — the
 * distinct piece here is the pinned "+ Create new rate" row, shown whenever
 * the line's computed rate doesn't match anything already configured. This
 * is the only inline-create-from-a-picker pattern in the app; every other
 * picker only ever selects from what already exists.
 */
export function InvoiceTaxRatePicker({
  value,
  selectedLabel,
  computedRate,
  onChange,
  onMarkNonTaxable,
  disabled,
  className,
}: InvoiceTaxRatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { taxRates } = useTaxRates();

  function close() {
    setIsOpen(false);
  }

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        close();
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const isUnmatched = !value && computedRate != null;
  const triggerLabel = selectedLabel ?? (computedRate != null ? `${computedRate.toFixed(2)}%` : null);

  return (
    <>
      <div ref={containerRef} className={cn("relative inline-flex", className)}>
        <button
          type="button"
          disabled={disabled}
          onClick={() => (isOpen ? close() : setIsOpen(true))}
          className={cn(
            "inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
            isUnmatched
              ? "bg-amber-500/15 text-amber-400 hover:bg-amber-500/25"
              : "bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25"
          )}
          title={isUnmatched ? "No configured tax rate matches this line — pick one or create it" : (selectedLabel ?? undefined)}
        >
          {triggerLabel ?? "T"}
          <ChevronDown className="h-2.5 w-2.5 flex-shrink-0" />
        </button>

        {isOpen && (
          <div className="absolute left-0 top-full z-20 mt-1.5 w-64 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/40 animate-in fade-in zoom-in-95 duration-100">
            {isUnmatched && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    setCreateOpen(true);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-medium text-cyan-400 transition-colors duration-150 hover:bg-cyan-500/10"
                >
                  <Plus className="h-3.5 w-3.5 flex-shrink-0" />
                  Create new rate ({computedRate!.toFixed(2)}%)
                </button>
                <div className="h-px bg-zinc-800" />
              </>
            )}

            <div className="max-h-64 overflow-y-auto">
              {taxRates.length === 0 ? (
                <p className="px-3 py-3 text-xs text-zinc-500">No tax rates configured</p>
              ) : (
                taxRates.map((rate) => (
                  <button
                    key={rate.id}
                    type="button"
                    onClick={() => {
                      onChange(rate.id);
                      close();
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800/60"
                  >
                    <span className="min-w-0 flex-1 truncate">{rate.name}</span>
                    {rate.id === value && <Check className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />}
                  </button>
                ))
              )}
            </div>

            {onMarkNonTaxable && (
              <>
                <div className="h-px bg-zinc-800" />
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onMarkNonTaxable();
                  }}
                  className="flex w-full items-center px-3 py-2 text-left text-xs font-medium text-zinc-500 transition-colors duration-150 hover:bg-zinc-800/60 hover:text-zinc-300"
                >
                  Mark as non-taxable
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <TaxRateFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultRate={computedRate ?? 0}
        onCreated={(newRate) => onChange(newRate.id)}
      />
    </>
  );
}
