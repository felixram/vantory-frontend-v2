"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, Archive, Plus } from "lucide-react";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { useAuth } from "@/hooks/useAuth";
import { useLocations } from "@/hooks/useLocations";
import { useSuppliers } from "@/hooks/useSuppliers";
import { FilterSelect } from "@/components/products/FilterSelect";
import { AddStockDialog } from "@/components/stock/AddStockDialog";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";
import { STOCK_STATUSES } from "@/types/stock";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<(typeof STOCK_STATUSES)[number], string> = {
  OK: "In Stock",
  LOW: "Low Stock",
  OUT_OF_STOCK: "Out of Stock",
};

const STATUS_OPTIONS = STOCK_STATUSES.map((status) => ({ id: status, name: STATUS_LABELS[status] }));

interface StockFiltersProps {
  search: string;
  location: string;
  supplier: string;
  status: string;
  archived: string;
  /** When set, the sidebar has a location locked — show that instead of the Locations picker. */
  lockedLocationName?: string | null;
}

/**
 * Filter bar for the Stock list — search + Location/Status filters for
 * everyone, Supplier filter for admins/managers only (non-elevated users
 * are implicitly scoped to their own location server-side, so a supplier
 * picker adds nothing for them). Also owns the "Archived" toggle, which
 * flips the row-actions menu (see StockRowActions) between Archive/Restore.
 */
export function StockFilters({ search, location, supplier, status, archived, lockedLocationName }: StockFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isElevated } = useAuth();
  const { locations } = useLocations();
  const { suppliers } = useSuppliers();
  const [searchValue, setSearchValue] = useState(search);

  function updateParams(next: {
    search?: string;
    location?: string;
    supplier?: string;
    status?: string;
    archived?: string;
  }) {
    const params = new URLSearchParams({
      ...(search && { search }),
      ...(location && { location }),
      ...(supplier && { supplier }),
      ...(status && { status }),
      ...(archived && { archived }),
      ...next,
    });
    for (const key of ["search", "location", "supplier", "status", "archived"]) {
      if (!params.get(key)) params.delete(key);
    }
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  const debouncedSearch = useDebouncedCallback((value: string) => {
    updateParams({ search: value });
  }, 300);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
      <div className="relative flex-1 sm:min-w-[220px]">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by product, SKU, or location..."
          value={searchValue}
          onChange={(e) => {
            setSearchValue(e.target.value);
            debouncedSearch(e.target.value);
          }}
          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {lockedLocationName ? (
          <LocationLockedBadge locationName={lockedLocationName} />
        ) : (
          <FilterSelect
            label="Locations"
            value={location}
            options={locations}
            onChange={(id) => updateParams({ location: id })}
          />
        )}

        {isElevated && (
          <FilterSelect
            label="Suppliers"
            value={supplier}
            options={suppliers}
            onChange={(id) => updateParams({ supplier: id })}
          />
        )}

        <FilterSelect
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(id) => updateParams({ status: id })}
        />

        <button
          type="button"
          onClick={() => updateParams({ archived: archived === "true" ? "" : "true" })}
          aria-pressed={archived === "true"}
          className={cn(
            "flex h-10 flex-shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors duration-150",
            archived === "true"
              ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
              : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:border-zinc-700"
          )}
        >
          <Archive className="h-4 w-4" />
          Archived
        </button>
      </div>
    </div>
  );
}

/**
 * Header-row "Add Stock" trigger. Split out from the page's server component
 * (which can't hold the open/close state itself) but kept in this file
 * rather than a 6th component file — AddStockDialog is fully self-contained,
 * so this wrapper is just a few lines of useState.
 */
export function AddStockButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex flex-shrink-0 items-center gap-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-4 py-2.5 text-sm font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors duration-150 hover:from-cyan-500/30 hover:to-cyan-600/20"
      >
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">Add Stock</span>
      </button>

      <AddStockDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
