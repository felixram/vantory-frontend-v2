"use client";

import { Trash2 } from "lucide-react";
import type { ProductPickerItem } from "./ProductPicker";
import { formatMoney } from "@/lib/formatMoney";

interface CreatePurchaseOrderItemsTableProps {
  items: ProductPickerItem[];
  onChangeQty: (productId: string, qty: number) => void;
  onChangeUnitPrice: (productId: string, unitPrice: number) => void;
  onRemove: (productId: string) => void;
  /** ISO 4217 code (null = tenant default / USD). */
  currency?: string | null;
  disabled?: boolean;
}

/**
 * Local-state-only editable table of line items staged for a new PO —
 * nothing here is persisted until the page's createWithItems submit fires.
 * Rows come from ProductPicker's onAdd callback; qty/price stay editable
 * and rows are removable before submit.
 */
export function CreatePurchaseOrderItemsTable({
  items,
  onChangeQty,
  onChangeUnitPrice,
  onRemove,
  currency,
  disabled,
}: CreatePurchaseOrderItemsTableProps) {
  const formatCurrency = (value: number) => formatMoney(value, currency);
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center">
        <p className="text-sm text-zinc-500">No items added yet. Search for a product above to get started.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-800 bg-zinc-900/60 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            <th className="px-4 py-2.5">Product</th>
            <th className="px-4 py-2.5">SKU</th>
            <th className="w-24 px-4 py-2.5">Qty</th>
            <th className="w-28 px-4 py-2.5">Unit</th>
            <th className="w-32 px-4 py-2.5">Unit Price</th>
            <th className="w-28 px-4 py-2.5 text-right">Line Total</th>
            <th className="w-10 px-4 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/60">
          {items.map((item) => (
            <tr key={item.product_id}>
              <td className="px-4 py-2.5 text-zinc-200">{item.product.name}</td>
              <td className="px-4 py-2.5 text-zinc-500">{item.product.sku ?? "—"}</td>
              <td className="px-4 py-2.5">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={item.qty}
                  disabled={disabled}
                  onChange={(e) => {
                    const parsed = e.target.valueAsNumber;
                    onChangeQty(item.product_id, Number.isNaN(parsed) ? 0 : parsed);
                  }}
                  className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </td>
              <td className="px-4 py-2.5 text-zinc-400">{item.unit}</td>
              <td className="px-4 py-2.5">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={item.unit_price}
                  disabled={disabled}
                  onChange={(e) => {
                    const parsed = e.target.valueAsNumber;
                    onChangeUnitPrice(item.product_id, Number.isNaN(parsed) ? 0 : parsed);
                  }}
                  className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums text-zinc-200">
                {formatCurrency(item.qty * item.unit_price)}
              </td>
              <td className="px-4 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => onRemove(item.product_id)}
                  disabled={disabled}
                  className="text-zinc-500 transition-colors duration-150 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Remove</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
