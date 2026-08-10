"use client";

import { Building2, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "@/components/products/FormField";
import { Combobox } from "@/components/products/Combobox";
import { useLocationForm } from "@/hooks/useLocationForm";
import { useTaxRates } from "@/hooks/useTaxRates";
import { cn } from "@/lib/utils";
import type { Location } from "./LocationsTable";

interface LocationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location?: Location;
}

export function LocationFormDialog({ open, onOpenChange, location }: LocationFormDialogProps) {
  const { taxRates } = useTaxRates();
  const { form, handleSave, isSaving, isEditing } = useLocationForm(location, () => onOpenChange(false));

  function handleOpenChange(next: boolean) {
    if (!next) form.reset();
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
              {isEditing ? (
                <Building2 className="h-5 w-5 text-cyan-400" />
              ) : (
                <Plus className="h-5 w-5 text-cyan-400" />
              )}
            </div>
            <div>
              <DialogTitle>{isEditing ? "Edit Location" : "Add Location"}</DialogTitle>
              <DialogDescription>
                {isEditing ? "Update this location's details" : "Add a new store or warehouse location"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-6 pt-2">
          <FormField control={form.control} name="name" label="Name" placeholder="e.g., Downtown Warehouse" required />
          <FormField control={form.control} name="address" label="Address" placeholder="123 Main St" required />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="city" label="City" placeholder="Optional" />
            <FormField control={form.control} name="postalCode" label="Postal Code" placeholder="Optional" />
          </div>

          {isEditing && (
            <>
              <div className="flex items-center justify-between rounded-xl border border-zinc-700/50 bg-zinc-800/30 p-4">
                <div>
                  <p className="text-sm font-medium text-zinc-200">Active</p>
                  <p className="text-xs text-zinc-500">
                    {form.watch("isActive") ? "This location is in use" : "This location is inactive"}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.watch("isActive")}
                  onClick={() => form.setValue("isActive", !form.watch("isActive"))}
                  className={cn(
                    "relative h-6 w-11 flex-shrink-0 rounded-full transition-colors duration-200",
                    form.watch("isActive") ? "bg-cyan-500" : "bg-zinc-600"
                  )}
                >
                  <span
                    className={cn(
                      "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200",
                      form.watch("isActive") && "translate-x-5"
                    )}
                  />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Default Purchase Tax</label>
                  <Combobox
                    value={form.watch("default_purchase_tax_rate_id") || ""}
                    onChange={(id) => form.setValue("default_purchase_tax_rate_id", id || null)}
                    options={taxRates}
                    placeholder="None (optional)"
                    clearLabel="No tax rate"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Default Sales Tax</label>
                  <Combobox
                    value={form.watch("default_sales_tax_rate_id") || ""}
                    onChange={(id) => form.setValue("default_sales_tax_rate_id", id || null)}
                    options={taxRates}
                    placeholder="None (optional)"
                    clearLabel="No tax rate"
                  />
                </div>
              </div>
            </>
          )}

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
              {isSaving ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Location"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
