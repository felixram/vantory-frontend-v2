"use client";

import { useState } from "react";
import { Search, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Combobox } from "@/components/products/Combobox";
import { useProductSearch, type ProductSearchResult } from "@/hooks/useProductSearch";
import { useStockUnitState } from "@/hooks/useStockUnitState";
import { useStockActions } from "@/hooks/useStockActions";
import { useLocations } from "@/hooks/useLocations";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface AddStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddStockDialog({ open, onOpenChange }: AddStockDialogProps) {
  const [selected, setSelected] = useState<ProductSearchResult | null>(null);
  const [locationId, setLocationId] = useState("");
  const [qty, setQty] = useState("");
  const [minimum, setMinimum] = useState("");
  const [par, setPar] = useState("");

  const { query, search, products, isLoading: isSearching, hasQuery } = useProductSearch();
  const { locations, isLoading: isLoadingLocations } = useLocations();
  const { user, isAdmin } = useAuth();
  const { create, isLoading } = useStockActions();

  const { unitName, setUnitName, hasMultipleUnits, conversions } = useStockUnitState({
    productId: selected?.id ?? "",
    enabled: open && !!selected,
    defaultUnitStrategy: "firstPurchasable",
  });

  const effectiveLocationId = isAdmin ? locationId : (user?.location_id ?? "");
  const parsedQty = Number(qty);
  const isValid = Boolean(selected) && Boolean(effectiveLocationId) && Number.isFinite(parsedQty) && parsedQty >= 0;

  function reset() {
    setSelected(null);
    setLocationId("");
    setQty("");
    setMinimum("");
    setPar("");
  }

  function handleOpenChange(next: boolean) {
    if (isLoading) return;
    if (!next) reset();
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (!isValid || !selected) return;
    const unit_name = unitName || undefined;
    const parsedMinimum = minimum.trim() !== "" ? Number(minimum) : undefined;
    const parsedPar = par.trim() !== "" ? Number(par) : undefined;

    await create({
      product_id: selected.id,
      location_id: effectiveLocationId,
      qty: parsedQty,
      minimumStockLevel: parsedMinimum,
      parLevel: parsedPar,
      unit_name,
    });
    reset();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Stock</DialogTitle>
          <DialogDescription>Create a new stock record for a product at a location.</DialogDescription>
        </DialogHeader>

        {!selected ? (
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Product</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Search products by name or SKU..."
                className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
              />
            </div>
            {hasQuery && (
              <div className="max-h-56 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900/60">
                {isSearching ? (
                  <p className="px-3 py-3 text-xs text-zinc-500">Searching...</p>
                ) : products.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-zinc-500">No products found</p>
                ) : (
                  products.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setSelected(product)}
                      className="flex w-full items-center justify-between gap-2 border-b border-zinc-800/60 px-3 py-2.5 text-left text-sm transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/60"
                    >
                      <span className="min-w-0 flex-1 truncate text-zinc-200">{product.name}</span>
                      {product.sku && <span className="flex-shrink-0 text-xs text-zinc-500">{product.sku}</span>}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{selected.name}</p>
                {selected.sku && <p className="text-xs text-zinc-500">{selected.sku}</p>}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex-shrink-0 text-xs font-medium text-zinc-400 transition-colors duration-150 hover:text-white"
              >
                Change
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Location</label>
              {isAdmin ? (
                <Combobox
                  value={locationId}
                  options={locations}
                  onChange={setLocationId}
                  placeholder="Select a location..."
                  isLoading={isLoadingLocations}
                />
              ) : (
                <div className="flex h-10 items-center rounded-xl border border-zinc-800 bg-zinc-900/30 px-3.5 text-sm text-zinc-400">
                  {locations.find((l) => l.id === user?.location_id)?.name ?? "Your assigned location"}
                </div>
              )}
            </div>

            <div className={cn("grid gap-2", hasMultipleUnits ? "grid-cols-2" : "grid-cols-1")}>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">Quantity</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
                />
              </div>
              {hasMultipleUnits && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Unit</label>
                  <select
                    value={unitName}
                    onChange={(e) => setUnitName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
                  >
                    {conversions?.map((c) => (
                      <option key={c.unit_name} value={c.unit_name}>
                        {c.unit_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">Minimum Level</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Optional"
                  value={minimum}
                  onChange={(e) => setMinimum(e.target.value)}
                  className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">Par Level</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Optional"
                  value={par}
                  onChange={(e) => setPar(e.target.value)}
                  className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
                />
              </div>
            </div>
          </>
        )}

        <DialogFooter>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            disabled={isLoading}
            className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading || !isValid}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {isLoading ? "Creating..." : "Add Stock"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
