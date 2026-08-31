"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import type { Supplier } from "@/components/suppliers/SuppliersTable";

const supplierSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  contact_name: z.string().trim().min(1, "Contact name is required"),
  phone: z.string().trim().optional(),
  email: z.union([z.email(), z.literal("")]).optional(),
  address: z.string().trim().optional(),
  delivery_days: z.string().trim().optional(),
  minimum_order_amount: z.number().optional(),
  free_shipping_minimum: z.number().optional(),
  shipping_fee: z.number().optional(),
  supplier_type: z.enum(["PRIMARY", "SECONDARY"]),
  preferred_order_method: z.string().optional(),
  currency: z.string().optional(),
  notes: z.string().trim().optional(),
});

export type SupplierFormData = z.infer<typeof supplierSchema>;

const emptyValues: SupplierFormData = {
  name: "",
  contact_name: "",
  phone: "",
  email: "",
  address: "",
  delivery_days: "",
  minimum_order_amount: undefined,
  free_shipping_minimum: undefined,
  shipping_fee: undefined,
  supplier_type: "PRIMARY",
  preferred_order_method: "",
  currency: "",
  notes: "",
};

function valuesFromSupplier(supplier: Supplier): SupplierFormData {
  return {
    name: supplier.name,
    contact_name: supplier.contact_name,
    phone: supplier.phone ?? "",
    email: supplier.email ?? "",
    address: supplier.address ?? "",
    delivery_days: supplier.delivery_days ?? "",
    minimum_order_amount: supplier.minimum_order_amount ?? undefined,
    free_shipping_minimum: supplier.free_shipping_minimum ?? undefined,
    shipping_fee: supplier.shipping_fee ?? undefined,
    supplier_type: (supplier.supplier_type as "PRIMARY" | "SECONDARY") ?? "PRIMARY",
    preferred_order_method: supplier.preferred_order_method ?? "",
    currency: supplier.currency ?? "",
    notes: supplier.notes ?? "",
  };
}

/** Backs SupplierFormDialog for both Create and Edit — same reasoning v1
 * uses one dialog for both: the backend rejects renames, so edit mode just
 * disables the name field and calls `update` instead of `create`. */
export function useSupplierForm(supplier: Supplier | undefined, onSaved?: () => void) {
  const router = useRouter();
  // Synchronous double-submit guard — see useProductForm.ts for why this
  // can't just be mutation.isPending (a rapid double-click can fire twice
  // before the first render reflecting isPending=true commits).
  const isSubmittingRef = useRef(false);
  const isEditing = !!supplier;
  const utils = trpc.useUtils();

  const form = useForm<SupplierFormData>({
    resolver: zodResolver(supplierSchema),
    // `values` (not `defaultValues`) so reopening Edit after a save reflects
    // the fresh supplier prop rather than whatever was in the form at first
    // mount — SupplierRowActions doesn't remount across router.refresh().
    values: supplier ? valuesFromSupplier(supplier) : emptyValues,
  });

  const createMutation = trpc.supplier.create.useMutation({
    onSuccess: () => {
      toast.success("Supplier created!");
      form.reset(emptyValues);
      // router.refresh() only re-runs server components — it doesn't touch
      // the client-side query cache that useSuppliers() (a plain useQuery
      // with a 10-minute staleTime) reads from, so a newly created supplier
      // wouldn't show up in any Supplier picker (Product form, PO Create
      // page, etc.) until that cache naturally expired.
      utils.supplier.getAll.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to create supplier"),
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  const updateMutation = trpc.supplier.update.useMutation({
    onSuccess: () => {
      toast.success("Supplier updated!");
      utils.supplier.getAll.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to update supplier"),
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
    const shared = {
      phone: data.phone?.trim() || undefined,
      email: data.email?.trim() || "",
      address: data.address?.trim() || undefined,
      delivery_days: data.delivery_days?.trim() || undefined,
      minimum_order_amount: data.minimum_order_amount,
      free_shipping_minimum: data.free_shipping_minimum,
      shipping_fee: data.shipping_fee,
      supplier_type: data.supplier_type,
      preferred_order_method: (data.preferred_order_method || undefined) as
        | "EMAIL"
        | "PHONE"
        | "WEBSITE"
        | "IN_PERSON"
        | "FAX"
        | "OTHER"
        | undefined,
      currency: data.currency || "",
      notes: data.notes?.trim() || undefined,
    };

    if (isEditing) {
      updateMutation.mutate({
        supplierId: supplier.id,
        contact_name: data.contact_name.trim(),
        ...shared,
      });
    } else {
      createMutation.mutate({
        name: data.name.trim(),
        contact_name: data.contact_name.trim(),
        ...shared,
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
