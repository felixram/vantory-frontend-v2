"use client";

import { useState } from "react";
import { AdjustStockDialog } from "@/components/stock/AdjustStockDialog";
import type { StockListItem } from "@/types/stock";

/** Qty shown in `display_unit` when the row resolves one, else the raw base-unit qty. */
function formatQty(stock: StockListItem): string {
  if (stock.display_unit && stock.displayConversionFactor) {
    return `${stock.qty / stock.displayConversionFactor} ${stock.display_unit}`;
  }
  return stock.product?.baseUnitName ? `${stock.qty} ${stock.product.baseUnitName}` : String(stock.qty);
}

/**
 * The Qty column in the stock list. When the row is adjustable (has a
 * product and isn't archived) the value is a button that opens Adjust Stock
 * straight into "Set to" mode — one click to correct a count, vs. the
 * three the `⋯` menu takes.
 */
export function StockQtyCell({ stock, archived }: { stock: StockListItem; archived: boolean }) {
  const [open, setOpen] = useState(false);
  const adjustable = Boolean(stock.productId && stock.product) && !archived;
  const label = formatQty(stock);

  if (!adjustable) {
    return <span>{label}</span>;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Adjust stock"
        className="rounded underline-offset-2 outline-none transition-colors hover:text-cyan-300 hover:underline focus-visible:text-cyan-300 focus-visible:underline"
      >
        {label}
      </button>

      <AdjustStockDialog
        open={open}
        onOpenChange={setOpen}
        defaultMode="set"
        stock={{
          id: stock.id,
          productId: stock.productId!,
          productName: stock.product?.name ?? "Unknown product",
          qty: stock.qty,
          locationId: stock.location_id,
          locationName: stock.location?.name ?? null,
          baseUnitName: stock.product?.baseUnitName ?? null,
          minimumStockLevel: stock.minimumStockLevel,
          parLevel: stock.parLevel,
        }}
      />
    </>
  );
}
