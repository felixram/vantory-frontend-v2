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
 * search-then-pick UI (PO item picker, invoice line matching, etc). Only
 * fires once at least one character is typed — an empty query would return
 * the full paginated catalog, which isn't useful for a picker.
 *
 * `supplierId`, when given, scopes results to that supplier's catalog
 * (combines with `search` server-side via AND) — callers can omit it or
 * pass `undefined` to search the whole tenant catalog.
 */
export function useProductSearch(supplierId?: string) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const debounce = useDebouncedCallback((q: string) => setDebouncedQuery(q), 300);

  function search(q: string) {
    setQuery(q);
    debounce(q);
  }

  const { data, isFetching } = trpc.product.getAll.useQuery(
    { search: debouncedQuery, limit: 20, supplier_id: supplierId || undefined },
    { enabled: debouncedQuery.trim().length > 0, staleTime: 30 * 1000 }
  );

  return {
    query,
    search,
    products: (data?.products ?? []) as ProductSearchResult[],
    isLoading: isFetching,
    hasQuery: debouncedQuery.trim().length > 0,
  };
}
