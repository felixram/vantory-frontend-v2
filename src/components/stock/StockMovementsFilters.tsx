"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Combobox } from "@/components/products/Combobox";
import { useProductSearch } from "@/hooks/useProductSearch";
import { useLocations } from "@/hooks/useLocations";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";

interface StockMovementsFiltersProps {
  productId: string;
  productName: string;
  locationId: string;
  /** When set, the sidebar has a location locked — show that instead of the location picker. */
  lockedLocationName?: string | null;
}

/**
 * Product + location filters for the movements ledger. There is no
 * free-text `search` param on stockMovement.getAll (v1's ledger search box
 * only filtered already-loaded rows client-side — a documented bug), so
 * this deliberately offers only server-backed filters: a type-to-search
 * product picker (useProductSearch) and a location Combobox (useLocations).
 * The chosen product's id *and* name are pushed into the URL so the picker
 * can render the current selection without re-fetching or holding
 * client-only state that a page refresh would lose.
 */
export function StockMovementsFilters({ productId, productName, locationId, lockedLocationName }: StockMovementsFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [productOpen, setProductOpen] = useState(false);
  const { query, search, products, isLoading: isSearchingProducts, hasQuery } = useProductSearch();
  const { locations, isLoading: isLoadingLocations } = useLocations();

  function updateParams(next: { product_id?: string; product_name?: string; location_id?: string }) {
    const params = new URLSearchParams({
      ...(productId && { product_id: productId }),
      ...(productName && { product_name: productName }),
      ...(locationId && { location_id: locationId }),
    });
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  function selectProduct(id: string, name: string) {
    updateParams({ product_id: id, product_name: name });
    setProductOpen(false);
    search("");
  }

  function clearProduct() {
    updateParams({ product_id: "", product_name: "" });
    setProductOpen(false);
    search("");
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        {productId ? (
          <div className="flex h-10 items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 pl-3.5 pr-2 text-sm">
            <span className="min-w-0 flex-1 truncate text-zinc-200" title={productName}>
              {productName || "Selected product"}
            </span>
            <button
              type="button"
              onClick={clearProduct}
              className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
              aria-label="Clear product filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                setProductOpen(true);
              }}
              onFocus={() => setProductOpen(true)}
              onBlur={() => setTimeout(() => setProductOpen(false), 150)}
              placeholder="Filter by product name or SKU..."
              className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
            />
            {productOpen && hasQuery && (
              <div className="absolute left-0 top-full z-20 mt-1.5 max-h-64 w-full overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/40 animate-in fade-in zoom-in-95 duration-100">
                {isSearchingProducts ? (
                  <p className="px-3 py-3 text-xs text-zinc-500">Searching...</p>
                ) : products.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-zinc-500">No products found</p>
                ) : (
                  products.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectProduct(product.id, product.name)}
                      className="flex w-full items-center justify-between gap-2 border-b border-zinc-800/60 px-3 py-2.5 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/60"
                    >
                      <span className="min-w-0 flex-1 truncate">{product.name}</span>
                      {product.sku && <span className="flex-shrink-0 text-zinc-500">{product.sku}</span>}
                    </button>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      {lockedLocationName ? (
        <LocationLockedBadge locationName={lockedLocationName} />
      ) : (
        <Combobox
          value={locationId}
          options={locations}
          onChange={(id) => updateParams({ location_id: id })}
          placeholder="All Locations"
          clearLabel="All Locations"
          isLoading={isLoadingLocations}
          className="sm:w-56"
        />
      )}
    </div>
  );
}
