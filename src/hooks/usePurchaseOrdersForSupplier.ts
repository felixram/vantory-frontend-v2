"use client";

import { trpc } from "@/lib/trpc";

export interface PurchaseOrderOption {
  id: string;
  po_number: string | null;
  status: string;
}

/**
 * Candidate POs for invoice matching: a supplier's open POs (ORDERED /
 * PARTIALLY_RECEIVED) plus already-RECEIVED ones, so a reviewer can attach
 * an invoice that arrived after the goods (e.g. a corrected re-issue).
 * Bounded list + client-filtered Combobox — no debounced server search.
 */
export function usePurchaseOrdersForSupplier(supplierId: string | null | undefined) {
  const { data, isLoading } = trpc.purchaseOrder.getAll.useQuery(
    {
      supplier_id: supplierId ?? undefined,
      statuses: ["ORDERED", "PARTIALLY_RECEIVED", "RECEIVED"],
      limit: 200,
      mode: "list",
    },
    { enabled: !!supplierId, staleTime: 30 * 1000 }
  );

  return {
    purchaseOrders: (data?.results ?? []) as PurchaseOrderOption[],
    isLoading,
  };
}
