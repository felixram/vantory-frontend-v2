"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import type { Product } from "@/components/products/ProductsTable";

const productSchema = z.object({
  sku: z.string().trim().optional(),
  name: z.string().trim().min(1, "Name is required"),
  unit: z.array(z.string()),
  costPrice: z.number().optional(),
  costPriceUnit: z.string().nullable().optional(),
  sellingPrice: z.number().optional(),
  sellingPriceUnit: z.string().nullable().optional(),
  description: z.string().optional(),
  supplier_id: z.string().optional(),
  category_id: z.string().optional(),
  tax_rate_id: z.string().nullable().optional(),
  unitConversions: z
    .array(
      z.object({
        unit_name: z.string(),
        conversion_factor: z.number().positive(),
        is_base_unit: z.boolean(),
        is_purchasable: z.boolean().optional(),
      })
    )
    .optional(),
});

export type ProductFormData = z.infer<typeof productSchema>;

const emptyValues: ProductFormData = {
  sku: "",
  name: "",
  unit: [],
  costPrice: 0,
  costPriceUnit: null,
  sellingPrice: 0,
  sellingPriceUnit: null,
  description: "",
  supplier_id: "",
  category_id: "",
  tax_rate_id: null,
  unitConversions: [],
};

function valuesFromProduct(product: Product): ProductFormData {
  return {
    sku: product.sku ?? "",
    name: product.name,
    unit: product.unit ?? [],
    costPrice: product.version?.costPrice ?? 0,
    costPriceUnit: product.version?.costPriceUnit ?? null,
    sellingPrice: product.version?.sellingPrice ?? 0,
    sellingPriceUnit: product.version?.sellingPriceUnit ?? null,
    description: product.version?.description ?? "",
    supplier_id: product.supplier_id ?? "",
    category_id: product.category_id ?? "",
    tax_rate_id: product.tax_rate_id ?? null,
    unitConversions: (product.unitConversions ?? []).map((c) => ({
      unit_name: c.unit_name,
      conversion_factor: c.conversion_factor,
      is_base_unit: c.is_base_unit,
      is_purchasable: c.is_purchasable ?? true,
    })),
  };
}

/** Backs ProductFormDialog for both Create and Edit — same reasoning as
 * useSupplierForm.ts. Unlike suppliers, every field here (including name)
 * stays editable; only SKU is locked in edit mode (the backend has no
 * duplicate-check path for renaming a SKU on update). */
export function useProductForm(product: Product | undefined, onSaved?: () => void) {
  const router = useRouter();
  // Synchronous double-submit guard — see the comment in useSupplierForm.ts
  // (a rapid double-click can fire twice before isPending's first render
  // commits).
  const isSubmittingRef = useRef(false);
  const isEditing = !!product;

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    // `values` (not `defaultValues`) so reopening Edit after a save reflects
    // the fresh product prop rather than whatever was in the form at first
    // mount — ProductRowActions doesn't remount across router.refresh().
    values: product ? valuesFromProduct(product) : emptyValues,
  });

  const createMutation = trpc.product.create.useMutation({
    onSuccess: () => {
      toast.success("Product created!");
      form.reset(emptyValues);
      router.refresh();
      onSaved?.();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create product");
    },
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  const updateMutation = trpc.product.update.useMutation({
    onSuccess: () => {
      toast.success("Product updated!");
      router.refresh();
      onSaved?.();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update product");
    },
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  async function handleSave(e: React.BaseSyntheticEvent) {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    const valid = await form.trigger();
    if (!valid) {
      isSubmittingRef.current = false;
      return;
    }

    const data = form.getValues();
    if (!data.unit || data.unit.length === 0) {
      toast.error("Please select at least one unit");
      isSubmittingRef.current = false;
      return;
    }

    if (isEditing) {
      updateMutation.mutate({
        productId: product.id,
        name: data.name.trim(),
        unit: data.unit,
        unitConversions: data.unitConversions,
        costPrice: data.costPrice,
        costPriceUnit: data.costPriceUnit || undefined,
        sellingPrice: data.sellingPrice,
        sellingPriceUnit: data.sellingPriceUnit || undefined,
        description: data.description,
        // Update's schema now accepts an explicit null to *clear* the
        // field — unlike create, omitting the key would mean "leave
        // unchanged", so empty-from-the-Combobox must become null here,
        // not undefined.
        supplier_id: data.supplier_id || null,
        category_id: data.category_id || null,
        tax_rate_id: data.tax_rate_id || null,
      });
    } else {
      createMutation.mutate({
        // getValues() bypasses the schema's .trim() transform (only
        // handleSubmit's callback data gets transformed), so trim explicitly.
        sku: data.sku?.trim() || undefined,
        name: data.name.trim(),
        unit: data.unit,
        costPrice: data.costPrice,
        costPriceUnit: data.costPriceUnit || undefined,
        sellingPrice: data.sellingPrice,
        sellingPriceUnit: data.sellingPriceUnit || undefined,
        description: data.description,
        supplier_id: data.supplier_id || undefined,
        category_id: data.category_id || undefined,
        tax_rate_id: data.tax_rate_id || null,
        unitConversions: data.unitConversions && data.unitConversions.length > 0 ? data.unitConversions : undefined,
      });
    }
  }

  return {
    form,
    handleSave,
    isSaving: createMutation.isPending || updateMutation.isPending,
    isEditing,
  };
}
