"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import type { TaxRate } from "@/components/tax-rates/TaxRatesTable";

const taxRateSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  rate: z.number().min(0, "Rate can't be negative").max(100, "Rate can't exceed 100%"),
  type: z.enum(["purchase", "sales", "both"]),
});

export type TaxRateFormData = z.infer<typeof taxRateSchema>;

function emptyValuesWithRate(defaultRate: number): TaxRateFormData {
  return { name: "", rate: defaultRate, type: "both" };
}

function valuesFromTaxRate(taxRate: TaxRate): TaxRateFormData {
  return {
    name: taxRate.name,
    rate: taxRate.rate,
    type: taxRate.type as TaxRateFormData["type"],
  };
}

interface UseTaxRateFormOptions {
  /** Prefills the rate field for a fresh create — e.g. the effective rate computed from an invoice line's tax_amount, so the reviewer doesn't have to re-type it. Ignored when editing. */
  defaultRate?: number;
  onSaved?: () => void;
  /** Fired with the newly created row on a successful create (not update) — lets a caller like InvoiceTaxRatePicker auto-select it. */
  onCreated?: (taxRate: { id: string; name: string; rate: number; type: string }) => void;
}

/** Backs TaxRateFormDialog for both Create and Edit — same reasoning as useCategoryForm.ts. */
export function useTaxRateForm(taxRate: TaxRate | undefined, options: UseTaxRateFormOptions = {}) {
  const { defaultRate = 0, onSaved, onCreated } = options;
  const router = useRouter();
  // Synchronous double-submit guard — see useSupplierForm.ts for why this
  // can't just be mutation.isPending (a rapid double-click can fire twice
  // before the first render reflecting isPending=true commits).
  const isSubmittingRef = useRef(false);
  const isEditing = !!taxRate;
  const utils = trpc.useUtils();

  const form = useForm<TaxRateFormData>({
    resolver: zodResolver(taxRateSchema),
    // `values` (not `defaultValues`) so reopening Edit after a save reflects
    // the fresh taxRate prop rather than whatever was in the form at first
    // mount — TaxRateRowActions doesn't remount across router.refresh().
    values: taxRate ? valuesFromTaxRate(taxRate) : emptyValuesWithRate(defaultRate),
  });

  const createMutation = trpc.taxRate.create.useMutation({
    onSuccess: (data) => {
      toast.success("Tax rate created!");
      form.reset(emptyValuesWithRate(defaultRate));
      // router.refresh() doesn't invalidate the client-side query cache
      // useTaxRates() reads from (a plain useQuery with a 10-minute
      // staleTime) — without this, a newly created rate wouldn't show up
      // in any tax-rate picker until that cache naturally expired.
      utils.taxRate.getAll.invalidate();
      router.refresh();
      if (data.taxRate) onCreated?.(data.taxRate);
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to create tax rate"),
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  const updateMutation = trpc.taxRate.update.useMutation({
    onSuccess: () => {
      toast.success("Tax rate updated!");
      utils.taxRate.getAll.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to update tax rate"),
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
        id: taxRate.id,
        name: data.name.trim(),
        rate: data.rate,
        type: data.type,
      });
    } else {
      createMutation.mutate({
        name: data.name.trim(),
        rate: data.rate,
        type: data.type,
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
