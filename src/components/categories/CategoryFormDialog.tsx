"use client";

import { FolderTree, Plus } from "lucide-react";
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
import { useCategoryForm } from "@/hooks/useCategoryForm";
import { useTaxRates } from "@/hooks/useTaxRates";
import { cn } from "@/lib/utils";
import type { Category } from "./CategoriesTable";

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category;
}

export function CategoryFormDialog({ open, onOpenChange, category }: CategoryFormDialogProps) {
  const { taxRates } = useTaxRates();
  const { form, handleSave, isSaving, isEditing } = useCategoryForm(category, () => onOpenChange(false));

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
                <FolderTree className="h-5 w-5 text-cyan-400" />
              ) : (
                <Plus className="h-5 w-5 text-cyan-400" />
              )}
            </div>
            <div>
              <DialogTitle>{isEditing ? "Edit Category" : "Add Category"}</DialogTitle>
              <DialogDescription>
                {isEditing ? "Update this category's details" : "Create a new category to organize your products"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-6 pt-2">
          <FormField control={form.control} name="name" label="Name" placeholder="e.g., Electronics" required />
          <FormField
            control={form.control}
            name="description"
            label="Description"
            placeholder="Optional description"
          />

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

          <div className="flex items-center justify-between rounded-xl border border-zinc-700/50 bg-zinc-800/30 p-4">
            <div>
              <p className="text-sm font-medium text-zinc-200">Tax Exempt</p>
              <p className="text-xs text-zinc-500">
                {form.watch("is_tax_exempt")
                  ? "Products in this category are exempt from tax"
                  : "Tax will be applied to products in this category"}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.watch("is_tax_exempt")}
              onClick={() => form.setValue("is_tax_exempt", !form.watch("is_tax_exempt"))}
              className={cn(
                "relative h-6 w-11 flex-shrink-0 rounded-full transition-colors duration-200",
                form.watch("is_tax_exempt") ? "bg-cyan-500" : "bg-zinc-600"
              )}
            >
              <span
                className={cn(
                  "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200",
                  form.watch("is_tax_exempt") && "translate-x-5"
                )}
              />
            </button>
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
              {isSaving ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Category"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
