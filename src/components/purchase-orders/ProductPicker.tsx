"use client";

import { useState } from "react";
import { Search, Plus } from "lucide-react";
import { useProductSearch, type ProductSearchResult } from "@/hooks/useProductSearch";

export interface ProductPickerItem {
  product_id: string;
  product: { id: string; name: string; sku: string | null };
  qty: number;
  unit_price: number;
  unit: string;
}

interface ProductPickerProps {
  onAdd: (item: ProductPickerItem) => void;
  /** Product ids already on the order — filtered out of search results since adding a duplicate is rejected server-side. */
  excludeProductIds?: string[];
  disabled?: boolean;
  /** When given, search defaults to this supplier's catalog only — a "search all products" link lets the user broaden it (Product.supplier_id isn't always tagged/complete). */
  supplierId?: string;
}

/**
 * Shared search-then-configure product picker for building/editing PO line
 * items. Consolidates v1's three separate implementations (ProductSearch,
 * ProductSelectionTable, the unused usePOProductSearch hook) into one.
 * Purely presentational/callback-driven — callers own whatever happens with
 * the item next (append to a local draft list, or fire addItem/addItems).
 */
export function ProductPicker({ onAdd, excludeProductIds = [], disabled, supplierId }: ProductPickerProps) {
  const [searchAllSuppliers, setSearchAllSuppliers] = useState(false);
  // Reset the broadened-search opt-in when the supplier itself changes — it
  // shouldn't carry over to an unrelated supplier's picker session. Adjusted
  // during render (React's recommended pattern for prop-driven resets)
  // rather than in an effect, which would cause an extra render pass.
  const [prevSupplierId, setPrevSupplierId] = useState(supplierId);
  if (supplierId !== prevSupplierId) {
    setPrevSupplierId(supplierId);
    setSearchAllSuppliers(false);
  }

  const effectiveSupplierId = searchAllSuppliers ? undefined : supplierId;
  const { query, search, products, isLoading, hasQuery } = useProductSearch(effectiveSupplierId);
  const [selected, setSelected] = useState<ProductSearchResult | null>(null);
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState("");
  const [unitPrice, setUnitPrice] = useState("");

  const visibleProducts = products.filter((p) => !excludeProductIds.includes(p.id));

  function priceForUnit(product: ProductSearchResult, unitName: string) {
    return product.calculatedPrices?.cost?.find((c) => c.unit_name === unitName)?.price;
  }

  function pickProduct(product: ProductSearchResult) {
    const purchasableUnits = product.unitConversions.filter((u) => u.is_purchasable);
    const defaultUnitName =
      product.defaultUnit ||
      purchasableUnits[0]?.unit_name ||
      product.unitConversions[0]?.unit_name ||
      product.unit[0] ||
      "unit";

    setSelected(product);
    setUnit(defaultUnitName);
    const price = priceForUnit(product, defaultUnitName);
    setUnitPrice(price != null ? String(price) : "");
    setQty("1");
    search("");
  }

  function handleUnitChange(nextUnit: string) {
    setUnit(nextUnit);
    if (!selected) return;
    const price = priceForUnit(selected, nextUnit);
    if (price != null) setUnitPrice(String(price));
  }

  function reset() {
    setSelected(null);
    setQty("1");
    setUnit("");
    setUnitPrice("");
  }

  function handleAdd() {
    if (!selected) return;
    const parsedQty = Number(qty);
    const parsedPrice = Number(unitPrice);
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) return;
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) return;

    onAdd({
      product_id: selected.id,
      product: { id: selected.id, name: selected.name, sku: selected.sku },
      qty: parsedQty,
      unit_price: parsedPrice,
      unit,
    });
    reset();
  }

  const availableUnits = selected
    ? selected.unitConversions.length > 0
      ? selected.unitConversions.map((u) => u.unit_name)
      : selected.unit.length > 0
        ? selected.unit
        : ["unit"]
    : [];

  const canAdd = Number(qty) > 0 && Number(unitPrice) >= 0;

  return (
    <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      {!selected ? (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            value={query}
            onChange={(e) => search(e.target.value)}
            disabled={disabled}
            placeholder="Search products by name or SKU..."
            className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
          />
          {hasQuery && (
            <div className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-64 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/40 animate-in fade-in zoom-in-95 duration-100">
              {isLoading ? (
                <p className="px-3 py-3 text-xs text-zinc-500">Searching...</p>
              ) : visibleProducts.length === 0 ? (
                <div className="px-3 py-3 text-xs text-zinc-500">
                  {effectiveSupplierId ? (
                    <>
                      No matching products for this supplier.{" "}
                      <button
                        type="button"
                        onClick={() => setSearchAllSuppliers(true)}
                        className="font-medium text-cyan-400 underline-offset-2 hover:underline"
                      >
                        Search all products
                      </button>
                    </>
                  ) : (
                    "No products found"
                  )}
                </div>
              ) : (
                visibleProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => pickProduct(product)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition-colors duration-150 hover:bg-zinc-800/60"
                  >
                    <span className="min-w-0 flex-1 truncate text-zinc-200">{product.name}</span>
                    {product.sku && <span className="flex-shrink-0 text-xs text-zinc-500">{product.sku}</span>}
                  </button>
                ))
              )}
            </div>
          )}
          {supplierId && (
            <p className="mt-1.5 text-xs text-zinc-500">
              {searchAllSuppliers ? (
                <>
                  Searching all products.{" "}
                  <button
                    type="button"
                    onClick={() => setSearchAllSuppliers(false)}
                    className="font-medium text-cyan-400 underline-offset-2 hover:underline"
                  >
                    Limit to this supplier
                  </button>
                </>
              ) : (
                <>
                  Showing this supplier&apos;s products only.{" "}
                  <button
                    type="button"
                    onClick={() => setSearchAllSuppliers(true)}
                    className="font-medium text-cyan-400 underline-offset-2 hover:underline"
                  >
                    Search all products
                  </button>
                </>
              )}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{selected.name}</p>
              {selected.sku && <p className="text-xs text-zinc-500">{selected.sku}</p>}
            </div>
            <button
              type="button"
              onClick={reset}
              className="flex-shrink-0 text-xs font-medium text-zinc-400 transition-colors duration-150 hover:text-white"
            >
              Change
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Qty</label>
              <input
                type="number"
                min="0"
                step="any"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2.5 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Unit</label>
              <select
                value={unit}
                onChange={(e) => handleUnitChange(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2.5 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
              >
                {availableUnits.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Unit Price</label>
              <input
                type="number"
                min="0"
                step="any"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2.5 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={disabled || !canAdd}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </button>
        </div>
      )}
    </div>
  );
}
