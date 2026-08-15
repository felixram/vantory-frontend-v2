"use client";

import { Percent, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "@/components/products/FormField";
import { useTaxRateForm, type TaxRateFormData } from "@/hooks/useTaxRateForm";
import { cn } from "@/lib/utils";
import type { TaxRate } from "./TaxRatesTable";

interface TaxRateFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taxRate?: TaxRate;
  /** Prefills the rate field on create — e.g. an effective rate computed from an invoice line. */
  defaultRate?: number;
  /** Fired with the newly created row on create (not edit) — lets a caller auto-select it. */
  onCreated?: (taxRate: { id: string; name: string; rate: number; type: string }) => void;
}

const TYPE_OPTIONS: { value: TaxRateFormData["type"]; label: string }[] = [
  { value: "both", label: "Both" },
  { value: "purchase", label: "Purchase" },
  { value: "sales", label: "Sales" },
];

export function TaxRateFormDialog({ open, onOpenChange, taxRate, defaultRate, onCreated }: TaxRateFormDialogProps) {
  const { form, handleSave, isSaving, isEditing } = useTaxRateForm(taxRate, {
    defaultRate,
    onSaved: () => onOpenChange(false),
    onCreated,
  });

  function handleOpenChange(next: boolean) {
    if (!next) form.reset();
    onOpenChange(next);
  }

  const type = form.watch("type");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
              {isEditing ? <Percent className="h-5 w-5 text-cyan-400" /> : <Plus className="h-5 w-5 text-cyan-400" />}
            </div>
            <div>
              <DialogTitle>{isEditing ? "Edit Tax Rate" : "Add Tax Rate"}</DialogTitle>
              <DialogDescription>
                {isEditing ? "Update this tax rate's details" : "Create a new tax rate to apply to products and categories"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-6 pt-2">
          <FormField control={form.control} name="name" label="Name" placeholder="e.g., Standard Sales Tax" required />

          <div className="space-y-2">
            <label htmlFor="rate" className="text-sm font-medium text-zinc-300">
              Rate <span className="ml-0.5 text-rose-400">*</span>
            </label>
            <div className="relative">
              <input
                id="rate"
                type="number"
                step="0.01"
                min={0}
                max={100}
                placeholder="0.00"
                value={form.watch("rate") ?? ""}
                onChange={(e) => {
                  const parsed = e.target.valueAsNumber;
                  form.setValue("rate", Number.isNaN(parsed) ? 0 : parsed);
                }}
                className={cn(
                  "h-10 w-full rounded-xl border bg-zinc-900/50 px-3.5 pr-9 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50",
                  form.formState.errors.rate ? "border-rose-500/60" : "border-zinc-800"
                )}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-500">%</span>
            </div>
            {form.formState.errors.rate && <p className="text-xs text-rose-400">{form.formState.errors.rate.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Applies To</label>
            <div className="flex items-center gap-1 rounded-xl bg-zinc-800/50 p-1">
              {TYPE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => form.setValue("type", option.value)}
                  className={cn(
                    "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150",
                    type === option.value ? "bg-zinc-700/80 text-white shadow-sm" : "text-zinc-400 hover:text-zinc-200"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
            >
              {isSaving ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Tax Rate"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
