"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useDebouncedCallback } from "./useDebouncedCallback";

export interface ProductSearchUnit {
  unit_name: string;
  conversion_factor: number;
  is_base_unit: boolean | null;
  is_purchasable: boolean | null;
}

export interface ProductSearchResult {
  id: string;
  sku: string | null;
  name: string;
  unit: string[];
  defaultUnit: string | null;
  unitConversions: ProductSearchUnit[];
  calculatedPrices: {
    cost: { unit_name: string; price: number; is_base_unit: boolean | null; is_entered_unit: boolean }[] | null;
    baseUnitName: string | null;
  } | null;
}

/**
 * Debounced product search against `product.getAll`, shaped for a
 * search-then-pick UI (PO item picker, invoice line matching, etc).
 *
 * `supplierId`, when given, scopes results to that supplier's catalog
 * (combines with `search` server-side via AND) and also switches the hook
 * into "browse" mode — it fetches that supplier's catalog immediately, even
 * with no typed query, since the point of a scoped picker is to let the
 * user look through what's available, not only find things by name. With
 * no `supplierId`, the old reactive-search-only behavior applies: nothing
 * fires until at least one character is typed.
 */
export function useProductSearch(supplierId?: string) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const debounce = useDebouncedCallback((q: string) => setDebouncedQuery(q), 300);

  function search(q: string) {
    setQuery(q);
    debounce(q);
  }

  const hasQuery = debouncedQuery.trim().length > 0;

  const { data, isFetching } = trpc.product.getAll.useQuery(
    { search: debouncedQuery, limit: 150, supplier_id: supplierId || undefined },
    { enabled: Boolean(supplierId) || hasQuery, staleTime: 30 * 1000 }
  );

  return {
    query,
    search,
    debouncedQuery,
    products: (data?.products ?? []) as ProductSearchResult[],
    total: data?.pagination.total ?? 0,
    isLoading: isFetching,
    hasQuery,
  };
}
