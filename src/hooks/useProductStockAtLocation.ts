"use client";

import { useMemo } from "react";
import { trpc } from "@/lib/trpc";

export interface ProductStockInfo {
  /** Quantity in the display unit when one is set (converted from the stored base-unit qty), otherwise the raw base-unit qty. */
  qty: number;
  unitLabel: string | null;
  status: "OK" | "LOW" | "OUT_OF_STOCK";
}

/** Row shape returned by `stock.getAll` called with `mode: "list"` — see PurchaseOrderListItem in types/purchaseOrder.ts for why this is hand-declared rather than extracted from the list/full union output type. */
interface StockListRow {
  productId: string | null;
  qty: number;
  status: string;
  display_unit: string | null;
  displayConversionFactor: number | null;
  product: { baseUnitName: string | null } | null;
}

/**
 * Stock context for a supplier's products at one destination location —
 * purely informational (never used to hide a product from the picker, since
 * a product missing from this map may just be new to that location). Look
 * up by product id; absence means "no Stock row here."
 */
export function useProductStockAtLocation(locationId?: string, supplierId?: string) {
  const { data, isLoading } = trpc.stock.getAll.useQuery(
    { location_id: locationId, supplier_id: supplierId, mode: "list", limit: 100 },
    { enabled: Boolean(locationId && supplierId), staleTime: 30 * 1000 }
  );

  const stockByProductId = useMemo(() => {
    const map = new Map<string, ProductStockInfo>();
    for (const row of (data?.stocks ?? []) as StockListRow[]) {
      if (!row.productId) continue;
      const unitLabel = row.display_unit ?? row.product?.baseUnitName ?? null;
      const qty =
        row.display_unit && row.displayConversionFactor
          ? row.qty / row.displayConversionFactor
          : row.qty;
      map.set(row.productId, { qty, unitLabel, status: row.status as ProductStockInfo["status"] });
    }
    return map;
  }, [data]);

  return { stockByProductId, isLoading };
}
