"use client";

import { trpc } from "@/lib/trpc";

export interface PurchaseOrderOption {
  id: string;
  po_number: string | null;
}

/**
 * Candidate POs for invoice matching: ORDERED POs for one supplier. A
 * supplier won't realistically have hundreds of concurrently-ordered,
 * unreceived POs, so a bounded list + client-filtered Combobox is enough —
 * no need for a debounced server-search hook like useProductSearch.
 */
export function usePurchaseOrdersForSupplier(supplierId: string | null | undefined) {
  const { data, isLoading } = trpc.purchaseOrder.getAll.useQuery(
    { supplier_id: supplierId ?? undefined, status: "ORDERED", limit: 200, mode: "list" },
    { enabled: !!supplierId, staleTime: 30 * 1000 }
  );

  return {
    purchaseOrders: (data?.results ?? []) as PurchaseOrderOption[],
    isLoading,
  };
}
