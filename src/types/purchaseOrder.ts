import type { RouterOutputs } from "@/lib/trpc";

export const ORDER_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "ORDERED",
  "PARTIALLY_RECEIVED",
  "RECEIVED",
  "REJECTED",
  "CANCELLED",
] as const;

export type PurchaseOrderStatus = (typeof ORDER_STATUSES)[number];

export type PurchaseOrderDetail = RouterOutputs["purchaseOrder"]["getById"];
export type PurchaseOrderItem = PurchaseOrderDetail["purchaseOrderItems"][number];
export type PurchaseOrderAllowedAction = PurchaseOrderDetail["allowedActions"][number];
export type PurchaseOrderAuditLog = PurchaseOrderDetail["auditLogs"][number];

/**
 * Row shape returned by `purchaseOrder.getAll` called with `mode: "list"` —
 * the lightweight SQL-joined query the List/Approvals pages use. The `full`
 * mode returns a differently-shaped row (eager-loaded relations) that no v2
 * page currently consumes, so it's intentionally not modeled here.
 */
export interface PurchaseOrderListItem {
  id: string;
  po_number: string;
  status: PurchaseOrderStatus;
  currency: string | null;
  is_unlocked: boolean;
  createdAt: string | Date;
  itemsCount: number;
  total: number;
  supplier: { name: string } | null;
  destinationLocation: { name: string } | null;
  allowedActions: PurchaseOrderAllowedAction[];
}
