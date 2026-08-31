"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useLocations } from "@/hooks/useLocations";
import { FilterSelect } from "@/components/products/FilterSelect";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";
import { cn } from "@/lib/utils";

const PERIODS = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "quarter", label: "Quarter" },
  { value: "year", label: "Year" },
] as const;

interface SupplierPerformanceFiltersProps {
  period: string;
  location: string;
  currency: string;
  availableCurrencies: string[];
  /** When set, the sidebar has a location locked — show that instead of the Locations picker. */
  lockedLocationName?: string | null;
}

/**
 * Exposes the backend's real period enum (week/month/quarter/year) directly
 * instead of v1's "30/60/90 Days" dropdown, which mapped 60 and 90 both to
 * the same "quarter" window server-side — the labels implied more precision
 * than the API actually offered.
 */
export function SupplierPerformanceFilters({
  period,
  location,
  currency,
  availableCurrencies,
  lockedLocationName,
}: SupplierPerformanceFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isElevated } = useAuth();
  const { locations } = useLocations();

  function updateParams(next: { period?: string; location?: string; currency?: string }) {
    const params = new URLSearchParams({
      ...(period && { period }),
      ...(location && { location }),
      ...(currency && { currency }),
      ...next,
    });
    for (const key of ["period", "location", "currency"]) {
      if (!params.get(key)) params.delete(key);
    }
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1 rounded-xl bg-zinc-800/50 p-1">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            onClick={() => updateParams({ period: p.value })}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150",
              period === p.value ? "bg-zinc-700/80 text-white shadow-sm" : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {availableCurrencies.length > 1 && (
        <FilterSelect
          label="Currency"
          value={currency}
          options={availableCurrencies.map((c) => ({ id: c, name: c }))}
          onChange={(id) => updateParams({ currency: id })}
        />
      )}

      {isElevated &&
        (lockedLocationName ? (
          <LocationLockedBadge locationName={lockedLocationName} />
        ) : (
          <FilterSelect label="Locations" value={location} options={locations} onChange={(id) => updateParams({ location: id })} />
        ))}
    </div>
  );
}
