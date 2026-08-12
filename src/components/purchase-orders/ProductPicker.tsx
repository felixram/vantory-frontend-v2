"use client";

import { useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Search, Plus, PackageSearch } from "lucide-react";
import { useProductSearch, type ProductSearchResult } from "@/hooks/useProductSearch";
import { useProductStockAtLocation, type ProductStockInfo } from "@/hooks/useProductStockAtLocation";
import { useSupplierProductSuggestions } from "@/hooks/useSupplierProductSuggestions";
import { cn } from "@/lib/utils";

// Fixed row height for the virtualized list — rows must render at a
// consistent height (enforced via `h-[--row-height]` below) since the
// virtualizer positions rows by estimateSize, not measured DOM size.
const ROW_HEIGHT = 52;

const STOCK_STATUS_RANK: Record<string, number> = { OUT_OF_STOCK: 0, LOW: 1, OK: 2 };
function stockRank(stock: ProductStockInfo | undefined) {
  return stock ? (STOCK_STATUS_RANK[stock.status] ?? 2) : 3;
}

export interface ProductPickerItem {
  product_id: string;
  product: { id: string; name: string; sku: string | null };
  qty: number;
  unit_price: number;
  unit: string;
}

interface ProductPickerProps {
  onAdd: (item: ProductPickerItem) => void;
  /** Product ids already on the order — filtered out of results since adding a duplicate is rejected server-side. */
  excludeProductIds?: string[];
  disabled?: boolean;
  /** Scopes the browsable list to this supplier's catalog only — a PO can never contain another supplier's products, so there's no bypass. */
  supplierId?: string;
  /** Destination location — used only to show stock context (qty/status) per product, never to hide anything. */
  locationId?: string;
}

const STATUS_STYLES: Record<string, string> = {
  OUT_OF_STOCK: "text-rose-400",
  LOW: "text-amber-400",
  OK: "text-zinc-500",
};

/**
 * Shared browse-and-configure product picker for building/editing PO line
 * items. Consolidates v1's three separate implementations (ProductSearch,
 * ProductSelectionTable, the unused usePOProductSearch hook) into one.
 * Purely presentational/callback-driven — callers own whatever happens with
 * the item next (append to a local draft list, or fire addItem/addItems).
 *
 * Strictly scoped to `supplierId` (no "search all suppliers" escape hatch —
 * a PO can only contain its own supplier's products). When a search matches
 * nothing here, an informational suggestion block points to whichever other
 * supplier(s) actually carry it, without offering to add it to this PO.
 */
export function ProductPicker({ onAdd, excludeProductIds = [], disabled, supplierId, locationId }: ProductPickerProps) {
  const { query, search, debouncedQuery, products, total, isLoading, hasQuery } = useProductSearch(supplierId);
  const { stockByProductId } = useProductStockAtLocation(locationId, supplierId);

  const [selected, setSelected] = useState<ProductSearchResult | null>(null);
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState("");
  const [unitPrice, setUnitPrice] = useState("");

  const visibleProducts = products.filter((p) => !excludeProductIds.includes(p.id));
  // Surface the most urgent-to-reorder items first (OUT_OF_STOCK, then LOW,
  // then OK, then not-yet-stocked-here) — stable sort preserves the server's
  // alphabetical order within each group. Only meaningful once we have
  // location-scoped stock data to rank by.
  const sortedProducts = useMemo(() => {
    if (!locationId) return visibleProducts;
    return [...visibleProducts].sort(
      (a, b) => stockRank(stockByProductId.get(a.id)) - stockRank(stockByProductId.get(b.id))
    );
  }, [visibleProducts, locationId, stockByProductId]);

  const scrollParentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: sortedProducts.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });

  const showSuggestions = Boolean(supplierId) && hasQuery && !isLoading && visibleProducts.length === 0;
  const { suggestions, isLoading: isLoadingSuggestions } = useSupplierProductSuggestions(
    debouncedQuery,
    supplierId,
    showSuggestions
  );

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
  const showList = Boolean(supplierId) || hasQuery;

  return (
    <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      {!selected ? (
        <div className="space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(e) => search(e.target.value)}
              disabled={disabled}
              placeholder={supplierId ? "Search this supplier's products..." : "Search products by name or SKU..."}
              className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          {showList && (
            <div ref={scrollParentRef} className="max-h-80 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900/60">
              {isLoading ? (
                <p className="px-3 py-3 text-xs text-zinc-500">Loading...</p>
              ) : sortedProducts.length === 0 ? (
                <div className="px-3 py-3 text-xs text-zinc-500">
                  {supplierId ? (
                    hasQuery ? (
                      <>No products match &quot;{query}&quot; for this supplier.</>
                    ) : (
                      "This supplier has no products in the catalog yet."
                    )
                  ) : (
                    "No products found"
                  )}

                  {showSuggestions && (
                    <div className="mt-3 space-y-1.5 border-t border-zinc-800 pt-3">
                      {isLoadingSuggestions ? (
                        <p>Checking other suppliers...</p>
                      ) : suggestions.length > 0 ? (
                        <>
                          <p className="flex items-center gap-1.5 font-medium text-zinc-400">
                            <PackageSearch className="h-3.5 w-3.5" />
                            Carried by other suppliers
                          </p>
                          {suggestions.map((s) => (
                            <div key={s.id} className="flex items-center justify-between gap-2 py-0.5 text-zinc-500">
                              <span className="min-w-0 flex-1 truncate">{s.name}</span>
                              <span className="flex-shrink-0 text-zinc-600">{s.supplierName}</span>
                            </div>
                          ))}
                        </>
                      ) : null}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ height: rowVirtualizer.getTotalSize(), position: "relative" }}>
                  {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                    const product = sortedProducts[virtualRow.index];
                    if (!product) return null;
                    const stock = stockByProductId.get(product.id);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => pickProduct(product)}
                        style={{ height: virtualRow.size, transform: `translateY(${virtualRow.start}px)` }}
                        className="absolute left-0 right-0 flex items-center justify-between gap-2 border-b border-zinc-800/60 px-3 text-left text-sm transition-colors duration-150 hover:bg-zinc-800/60"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-zinc-200">{product.name}</span>
                          {product.sku && <span className="block truncate text-xs text-zinc-500">{product.sku}</span>}
                        </span>
                        {locationId && (
                          <span className={cn("flex-shrink-0 text-xs tabular-nums", STATUS_STYLES[stock?.status ?? ""] ?? "text-zinc-600")}>
                            {stock ? `${stock.qty}${stock.unitLabel ? ` ${stock.unitLabel}` : ""}` : "Not stocked here"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {sortedProducts.length > 0 && total > products.length && (
                <p className="px-3 py-2 text-xs text-zinc-600">
                  +{total - products.length} more — refine your search to narrow results
                </p>
              )}
            </div>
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
