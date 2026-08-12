export const INVENTORY_COUNT_STATUS = {
  active: "ACTIVE",
  pending_review: "PENDING_REVIEW",
  completed: "COMPLETED",
} as const;

export type InventoryCountStatus = (typeof INVENTORY_COUNT_STATUS)[keyof typeof INVENTORY_COUNT_STATUS];

export interface UnitConversionRow {
  unit_name: string;
  conversion_factor: number;
  is_base_unit: boolean;
}

export interface CountEntryProduct {
  id: string;
  name: string;
  sku: string | null;
  unit?: string[];
  defaultUnit?: string | null;
  category: { id: string; name: string } | null;
  unitConversions?: UnitConversionRow[];
}

export interface CountEntry {
  id: string;
  session_id: string;
  stock_id: string;
  product_id: string;
  expected_qty: number;
  counted_qty: number | null;
  unit?: string | null;
  last_synced_at: string | Date | null;
  product: CountEntryProduct | null;
}

export interface CountSession {
  id: string;
  week_identifier: string;
  location_id: string;
  status: InventoryCountStatus;
  createdAt: string | Date;
  rejected_at?: string | Date | null;
  rejection_reason?: string | null;
}

export interface CountsForReviewRow {
  id: string;
  week_identifier: string;
  location_name: string;
  location_id: string | null;
  submitted_by_name: string;
  submitted_at: string | Date | null;
  entry_count: number;
}

export interface CountReviewEntry {
  id: string;
  product_id: string;
  stock_id: string;
  product_name: string;
  sku: string;
  category_name: string;
  unit: string;
  expected_qty: number;
  counted_qty: number | null;
  reviewed_qty: number | null;
  variance: number | null;
  unitConversions: UnitConversionRow[];
}

export interface CountReviewDetail {
  session: {
    id: string;
    week_identifier: string;
    location_name: string;
    location_id: string | null;
    submitted_by_name: string;
    submitted_at: string | Date | null;
    status: InventoryCountStatus;
    is_self_reviewed: boolean;
  };
  entries: CountReviewEntry[];
}
