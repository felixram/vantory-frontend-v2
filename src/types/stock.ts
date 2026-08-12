import type { RouterOutputs } from "@/lib/trpc";

export const STOCK_STATUSES = ["OK", "LOW", "OUT_OF_STOCK"] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export type StockDetail = RouterOutputs["stock"]["getById"];

export type StockMovementEntry = RouterOutputs["stockMovement"]["getAll"]["movements"][number];

/**
 * Row shape returned by `stock.getAll` called with `mode: "list"` (the
 * default, SQL-pushed-down mode — the only one any v2 page uses). `mode:
 * "full"` returns a differently-shaped row (eager-loaded relations, kept
 * only for backward compatibility) and isn't modeled here, same reasoning
 * as PurchaseOrderListItem in types/purchaseOrder.ts.
 */
export interface StockListItem {
  id: string;
  productId: string | null;
  location_id: string | null;
  qty: number;
  minimumStockLevel: number | null;
  parLevel: number | null;
  display_unit: string | null;
  status: StockStatus;
  displayConversionFactor: number | null;
  product: { id: string; name: string; sku: string | null; baseUnitName: string | null } | null;
  location: { id: string; name: string } | null;
}
