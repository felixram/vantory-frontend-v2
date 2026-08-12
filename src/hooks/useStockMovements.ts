"use client";

import { trpc } from "@/lib/trpc";

interface UseStockMovementsArgs {
  product_id?: string;
  location_id?: string;
  date_from?: string;
  date_to?: string;
  limit?: number;
  offset?: number;
  enabled?: boolean;
}

/**
 * Thin wrapper around stockMovement.getAll, parameterized by optional
 * product/location/date filters. Shared by the global movements ledger page
 * and the Detail page's embedded recent-movements panel — v1 had two
 * different fetch paths for this (a real filtered query for the ledger, and
 * a fetch-everything-then-client-filter-and-discard hack on the detail
 * page). One hook, one query shape, used both places.
 */
export function useStockMovements({
  product_id,
  location_id,
  date_from,
  date_to,
  limit = 50,
  offset = 0,
  enabled = true,
}: UseStockMovementsArgs) {
  const { data, isLoading, isFetching } = trpc.stockMovement.getAll.useQuery(
    { product_id, location_id, date_from, date_to, limit, offset },
    { enabled }
  );

  return {
    movements: data?.movements ?? [],
    total: data?.total ?? 0,
    hasMore: data?.pagination.hasMore ?? false,
    isLoading,
    isFetching,
  };
}
