"use client";

import { Package, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "./FormField";
import { Combobox } from "./Combobox";
import { UnitSelector } from "./UnitSelector";
import { PriceWithUnitInput } from "./PriceWithUnitInput";
import { useProductForm } from "@/hooks/useProductForm";
import { useCategories } from "@/hooks/useCategories";
import { useSuppliers } from "@/hooks/useSuppliers";
import { useTaxRates } from "@/hooks/useTaxRates";
import type { Product } from "./ProductsTable";

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product;
}

export function ProductFormDialog({ open, onOpenChange, product }: ProductFormDialogProps) {
  const { categories } = useCategories();
  const { suppliers } = useSuppliers();
  const { taxRates } = useTaxRates();

  const { form, handleSave, isSaving, isEditing } = useProductForm(product, () => onOpenChange(false));

  function handleOpenChange(next: boolean) {
    if (!next) form.reset();
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
              {isEditing ? (
                <Package className="h-5 w-5 text-cyan-400" />
              ) : (
                <Plus className="h-5 w-5 text-cyan-400" />
              )}
            </div>
            <div>
              <DialogTitle>{isEditing ? "Edit Product" : "Add Product"}</DialogTitle>
              <DialogDescription>
                {isEditing ? "Update this product's details" : "Fill in the details below to add a new product"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-6 pt-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="sku"
              label="SKU"
              placeholder="e.g., PROD-001"
              disabled={isEditing}
            />
            <FormField control={form.control} name="name" label="Name" placeholder="Product name" required />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Category</label>
              <Combobox
                value={form.watch("category_id") || ""}
                onChange={(id) => form.setValue("category_id", id)}
                options={categories}
                placeholder="Select category"
                clearLabel="No category"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Supplier</label>
              <Combobox
                value={form.watch("supplier_id") || ""}
                onChange={(id) => form.setValue("supplier_id", id)}
                options={suppliers}
                placeholder="Select supplier"
                clearLabel="No supplier"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Units</label>
            <UnitSelector
              value={form.watch("unit") || []}
              onChange={(units) => form.setValue("unit", units)}
              conversions={form.watch("unitConversions") || []}
              onConversionsChange={(conversions) => form.setValue("unitConversions", conversions)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PriceWithUnitInput
              control={form.control}
              setValue={form.setValue}
              priceName="costPrice"
              unitName="costPriceUnit"
              label="Cost Price"
              units={form.watch("unit") || []}
              unitConversions={form.watch("unitConversions") || []}
            />
            <PriceWithUnitInput
              control={form.control}
              setValue={form.setValue}
              priceName="sellingPrice"
              unitName="sellingPriceUnit"
              label="Selling Price"
              units={form.watch("unit") || []}
              unitConversions={form.watch("unitConversions") || []}
            />
          </div>

          <FormField control={form.control} name="description" label="Description" placeholder="Optional description" />

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Tax Rate</label>
            <Combobox
              value={form.watch("tax_rate_id") || ""}
              onChange={(id) => form.setValue("tax_rate_id", id || null)}
              options={taxRates}
              placeholder="None (optional)"
              clearLabel="No tax rate"
            />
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
              {isSaving ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Product"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
