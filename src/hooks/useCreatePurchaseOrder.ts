"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import type { ProductPickerItem } from "@/components/purchase-orders/ProductPicker";

/**
 * Drives the Create Purchase Order page: supplier/location selection,
 * the checkExisting "you might be duplicating a PO" notice, the local
 * (unsaved) line-items draft, and the final createWithItems submit.
 *
 * No RHF here (unlike useLocationForm.ts) — there's no existing entity to
 * prefill via `values`, the fields are two Combobox pickers plus a locally
 * held array (not a natural fit for a single zod-resolved form object), and
 * submit validity is a simple three-part guard rather than field-level
 * validation. Reusing the RHF pattern would just add indirection here.
 */
export function useCreatePurchaseOrder() {
  const router = useRouter();

  const [supplierId, setSupplierId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [items, setItems] = useState<ProductPickerItem[]>([]);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const { data: existingCheck } = trpc.purchaseOrder.checkExisting.useQuery(
    { supplier_id: supplierId, destination_location_id: locationId },
    { enabled: Boolean(supplierId && locationId) }
  );

  const createMutation = trpc.purchaseOrder.createWithItems.useMutation({
    onSuccess: (result) => {
      toast.success("Purchase order created!");
      router.push(`/purchase-orders/${result.purchaseOrderId}`);
    },
    onError: (error) => toast.error(error.message || "Failed to create purchase order"),
  });

  function handleSupplierChange(id: string) {
    setSupplierId(id);
    setNoticeDismissed(false);
  }

  function handleLocationChange(id: string) {
    setLocationId(id);
    setNoticeDismissed(false);
  }

  function addItem(item: ProductPickerItem) {
    setItems((prev) => [...prev, item]);
  }

  function updateItemQty(productId: string, qty: number) {
    setItems((prev) => prev.map((i) => (i.product_id === productId ? { ...i, qty } : i)));
  }

  function updateItemUnitPrice(productId: string, unit_price: number) {
    setItems((prev) => prev.map((i) => (i.product_id === productId ? { ...i, unit_price } : i)));
  }

  function removeItem(productId: string) {
    setItems((prev) => prev.filter((i) => i.product_id !== productId));
  }

  const subtotal = useMemo(() => items.reduce((sum, i) => sum + i.qty * i.unit_price, 0), [items]);

  const showExistingNotice = Boolean(existingCheck?.exists && existingCheck.po && !noticeDismissed);

  const validItems = items.every((i) => i.qty > 0 && i.unit_price >= 0);
  const canSubmit = Boolean(supplierId && locationId && items.length > 0 && validItems) && !createMutation.isPending;

  function handleSubmit() {
    if (!supplierId) {
      toast.error("Select a supplier");
      return;
    }
    if (!locationId) {
      toast.error("Select a destination location");
      return;
    }
    if (items.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    if (!validItems) {
      toast.error("Every item needs a positive quantity and a non-negative price");
      return;
    }

    createMutation.mutate({
      supplier_id: supplierId,
      destination_location_id: locationId,
      items: items.map((i) => ({
        product_id: i.product_id,
        qty: i.qty,
        unit_price: i.unit_price,
        unit: i.unit,
      })),
    });
  }

  return {
    supplierId,
    locationId,
    items,
    subtotal,
    existingPo: existingCheck?.exists ? existingCheck.po : null,
    showExistingNotice,
    dismissExistingNotice: () => setNoticeDismissed(true),
    handleSupplierChange,
    handleLocationChange,
    addItem,
    updateItemQty,
    updateItemUnitPrice,
    removeItem,
    canSubmit,
    isSubmitting: createMutation.isPending,
    handleSubmit,
  };
}
