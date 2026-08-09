"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";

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

const defaultValues: ProductFormData = {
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

export function useProductForm(onCreated?: () => void) {
  const router = useRouter();
  // React Query's `isPending` only updates on the next render, which isn't fast
  // enough to stop a rapid double-click/double-submit from firing the mutation
  // twice (confirmed via network inspection — two clicks batched into one
  // request containing two product.create calls). This ref is a synchronous
  // guard that closes that window.
  const isSubmittingRef = useRef(false);

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues,
  });

  const createMutation = trpc.product.create.useMutation({
    onSuccess: () => {
      toast.success("Product created!");
      form.reset(defaultValues);
      router.refresh();
      onCreated?.();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create product");
    },
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  // Not built with form.handleSubmit(callback): that wraps our callback in a
  // function react-hooks' ref-safety lint can't trace back to being an event
  // handler, so it flags the ref read/write inside as an unsafe render-time
  // access. Using trigger()/getValues() directly keeps the ref access at the
  // top level of the function that's actually assigned to onSubmit.
  async function handleCreate(e: React.BaseSyntheticEvent) {
    e.preventDefault();
    // Must be set synchronously, before any `await` — an async function still
    // runs its pre-await code synchronously, but everything after the first
    // `await` is a microtask. Setting the flag after an await leaves a window
    // where several rapid clicks all pass this guard before any of them
    // commits it (confirmed via network inspection: 4 clicks produced a
    // batched request with 4 product.create calls).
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

  return {
    form,
    handleCreate,
    isCreating: createMutation.isPending,
  };
}
