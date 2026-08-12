"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import type { Category } from "@/components/categories/CategoriesTable";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: z.string().trim().optional(),
  tax_rate_id: z.string().nullable().optional(),
  is_tax_exempt: z.boolean(),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

const emptyValues: CategoryFormData = {
  name: "",
  description: "",
  tax_rate_id: null,
  is_tax_exempt: false,
};

function valuesFromCategory(category: Category): CategoryFormData {
  return {
    name: category.name,
    description: category.description ?? "",
    tax_rate_id: category.tax_rate_id ?? null,
    is_tax_exempt: category.is_tax_exempt ?? false,
  };
}

/** Backs CategoryFormDialog for both Create and Edit — same reasoning as
 * useSupplierForm.ts/useProductForm.ts. */
export function useCategoryForm(category: Category | undefined, onSaved?: () => void) {
  const router = useRouter();
  // Synchronous double-submit guard — see useSupplierForm.ts for why this
  // can't just be mutation.isPending (a rapid double-click can fire twice
  // before the first render reflecting isPending=true commits).
  const isSubmittingRef = useRef(false);
  const isEditing = !!category;
  const utils = trpc.useUtils();

  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    // `values` (not `defaultValues`) so reopening Edit after a save reflects
    // the fresh category prop rather than whatever was in the form at first
    // mount — CategoryRowActions doesn't remount across router.refresh().
    values: category ? valuesFromCategory(category) : emptyValues,
  });

  const createMutation = trpc.category.create.useMutation({
    onSuccess: () => {
      toast.success("Category created!");
      form.reset(emptyValues);
      // router.refresh() doesn't invalidate the client-side query cache
      // useCategories() reads from (a plain useQuery with a 10-minute
      // staleTime) — without this, a newly created category wouldn't show
      // up in any Category picker until that cache naturally expired.
      utils.category.getAll.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to create category"),
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  const updateMutation = trpc.category.update.useMutation({
    onSuccess: () => {
      toast.success("Category updated!");
      utils.category.getAll.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to update category"),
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

    if (isEditing) {
      updateMutation.mutate({
        id: category.id,
        name: data.name.trim(),
        description: data.description?.trim() ?? "",
        tax_rate_id: data.tax_rate_id || null,
        is_tax_exempt: data.is_tax_exempt,
      });
    } else {
      createMutation.mutate({
        name: data.name.trim(),
        description: data.description?.trim() || undefined,
        tax_rate_id: data.tax_rate_id || undefined,
        is_tax_exempt: data.is_tax_exempt,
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
