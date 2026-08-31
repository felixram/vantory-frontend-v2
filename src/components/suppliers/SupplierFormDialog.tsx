"use client";

import { Truck } from "lucide-react";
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
import { useSupplierForm } from "@/hooks/useSupplierForm";
import { cn } from "@/lib/utils";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import type { Supplier } from "./SuppliersTable";

const ORDER_METHOD_OPTIONS = [
  { id: "EMAIL", name: "Email" },
  { id: "PHONE", name: "Phone" },
  { id: "WEBSITE", name: "Website" },
  { id: "IN_PERSON", name: "In Person" },
  { id: "FAX", name: "Fax" },
  { id: "OTHER", name: "Other" },
];

const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((c) => ({ id: c.code, name: `${c.code} — ${c.name}` }));

interface SupplierFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: Supplier;
}

export function SupplierFormDialog({ open, onOpenChange, supplier }: SupplierFormDialogProps) {
  const { form, handleSave, isSaving, isEditing } = useSupplierForm(supplier, () => onOpenChange(false));

  function handleOpenChange(next: boolean) {
    if (!next) form.reset();
    onOpenChange(next);
  }

  const supplierType = form.watch("supplier_type");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
              <Truck className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <DialogTitle>{isEditing ? "Edit Supplier" : "Add Supplier"}</DialogTitle>
              <DialogDescription>
                {isEditing ? "Update this supplier's details" : "Fill in the details below to add a new supplier"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-6 pt-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              label="Name"
              placeholder="Supplier name"
              required
              disabled={isEditing}
            />
            <FormField
              control={form.control}
              name="contact_name"
              label="Contact Name"
              placeholder="e.g., Jane Doe"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField control={form.control} name="phone" label="Phone" placeholder="Optional" />
            <FormField control={form.control} name="email" label="Email" placeholder="Optional" />
          </div>

          <FormField control={form.control} name="address" label="Address" placeholder="Optional" />

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Supplier Type</label>
            <div className="flex gap-2">
              {(["PRIMARY", "SECONDARY"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => form.setValue("supplier_type", type)}
                  className={cn(
                    "flex-1 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors duration-150",
                    supplierType === type
                      ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-400"
                      : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:border-zinc-700"
                  )}
                >
                  {type === "PRIMARY" ? "Primary" : "Secondary"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="delivery_days"
              label="Delivery Days"
              placeholder="e.g., Mon, Wed, Fri"
            />
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Preferred Order Method</label>
              <Combobox
                value={form.watch("preferred_order_method") || ""}
                onChange={(id) => form.setValue("preferred_order_method", id)}
                options={ORDER_METHOD_OPTIONS}
                placeholder="Select method"
                clearLabel="No preference"
              />
            </div>
          </div>

          <div className="space-y-2 sm:max-w-[calc(50%-0.5rem)]">
            <label className="text-sm font-medium text-zinc-300">Currency</label>
            <Combobox
              value={form.watch("currency") || ""}
              onChange={(id) => form.setValue("currency", id)}
              options={CURRENCY_OPTIONS}
              placeholder="Tenant default"
              clearLabel="Tenant default"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="minimum_order_amount"
              label="Minimum Order Amount"
              placeholder="0.00"
              type="number"
            />
            <FormField
              control={form.control}
              name="free_shipping_minimum"
              label="Free Shipping Minimum"
              placeholder="0.00"
              type="number"
            />
            <FormField control={form.control} name="shipping_fee" label="Shipping Fee" placeholder="0.00" type="number" />
          </div>

          <FormField control={form.control} name="notes" label="Notes" placeholder="Optional" />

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
              {isSaving ? "Saving..." : isEditing ? "Save Changes" : "Create Supplier"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
