"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import type { Location } from "@/components/locations/LocationsTable";

const locationSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  address: z.string().trim().min(1, "Address is required"),
  city: z.string().trim().optional(),
  postalCode: z.string().trim().optional(),
  isActive: z.boolean(),
  default_purchase_tax_rate_id: z.string().nullable().optional(),
  default_sales_tax_rate_id: z.string().nullable().optional(),
});

export type LocationFormData = z.infer<typeof locationSchema>;

const emptyValues: LocationFormData = {
  name: "",
  address: "",
  city: "",
  postalCode: "",
  isActive: true,
  default_purchase_tax_rate_id: null,
  default_sales_tax_rate_id: null,
};

function valuesFromLocation(location: Location): LocationFormData {
  return {
    name: location.name,
    address: location.address,
    city: location.city ?? "",
    postalCode: location.postalCode ?? "",
    isActive: location.active ?? true,
    default_purchase_tax_rate_id: location.default_purchase_tax_rate_id ?? null,
    default_sales_tax_rate_id: location.default_sales_tax_rate_id ?? null,
  };
}

/** Backs LocationFormDialog for both Create and Edit — same reasoning as
 * useSupplierForm.ts/useCategoryForm.ts. Unlike those, `isActive` and both
 * tax-rate defaults are edit-only: createLocationProcedure's input schema
 * doesn't accept them at all (matches v1 — a new location is always
 * created active with no tax defaults, set via a follow-up edit), so
 * LocationFormDialog hides those fields entirely when isEditing is false
 * rather than silently dropping whatever the user picked. */
export function useLocationForm(location: Location | undefined, onSaved?: () => void) {
  const router = useRouter();
  const isSubmittingRef = useRef(false);
  const isEditing = !!location;
  const utils = trpc.useUtils();

  const form = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    values: location ? valuesFromLocation(location) : emptyValues,
  });

  const createMutation = trpc.location.create.useMutation({
    onSuccess: () => {
      toast.success("Location created!");
      form.reset(emptyValues);
      // router.refresh() doesn't invalidate the client-side query cache
      // useLocations() reads from (a plain useQuery with a 10-minute
      // staleTime) — without this, a newly created location wouldn't show
      // up in any Location picker until that cache naturally expired.
      utils.location.getAll.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to create location"),
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  const updateMutation = trpc.location.update.useMutation({
    onSuccess: () => {
      toast.success("Location updated!");
      utils.location.getAll.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to update location"),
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
        id: location.id,
        name: data.name.trim(),
        address: data.address.trim(),
        city: data.city?.trim() ?? "",
        postalCode: data.postalCode?.trim() ?? "",
        isActive: data.isActive,
        default_purchase_tax_rate_id: data.default_purchase_tax_rate_id || null,
        default_sales_tax_rate_id: data.default_sales_tax_rate_id || null,
      });
    } else {
      createMutation.mutate({
        name: data.name.trim(),
        address: data.address.trim(),
        city: data.city?.trim() || undefined,
        postalCode: data.postalCode?.trim() || undefined,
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
