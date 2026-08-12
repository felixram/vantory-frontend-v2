"use client";

import { useMemo } from "react";
import { trpc } from "@/lib/trpc";

export interface SupplierProductSuggestion {
  id: string;
  name: string;
  sku: string | null;
  supplierName: string;
}

/**
 * Cross-supplier "did you mean" lookup: when a search matches nothing in the
 * PO's own supplier catalog, this surfaces which other supplier(s) actually
 * carry it. Informational only — callers must not offer to add these to the
 * current PO, since a PO can only contain its own supplier's products.
 */
export function useSupplierProductSuggestions(query: string, excludeSupplierId: string | undefined, enabled: boolean) {
  const { data, isFetching } = trpc.product.getAll.useQuery(
    { search: query, limit: 5 },
    { enabled, staleTime: 30 * 1000 }
  );

  const suggestions = useMemo<SupplierProductSuggestion[]>(() => {
    return (data?.products ?? [])
      .filter((p) => p.supplier?.id !== excludeSupplierId && p.supplier?.name)
      .map((p) => ({ id: p.id, name: p.name, sku: p.sku, supplierName: p.supplier!.name }));
  }, [data, excludeSupplierId]);

  return { suggestions, isLoading: isFetching };
}
