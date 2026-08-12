"use client";

import { usePathname, useRouter } from "next/navigation";
import { Combobox } from "@/components/products/Combobox";
import { useLocations } from "@/hooks/useLocations";
import { useAuth } from "@/hooks/useAuth";

interface LowStockReportFiltersProps {
  locationId: string;
}

/**
 * Location filter for the low-stock report. Only rendered for elevated
 * roles (ADMIN/MANAGER) — non-elevated users are already implicitly scoped
 * to their own location server-side (see getLocationFilter in the
 * lowStockReport controller), so a location picker would be a no-op filter
 * for them at best and a confusing dead control at worst.
 */
export function LowStockReportFilters({ locationId }: LowStockReportFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locations, isLoading } = useLocations();
  const { isElevated } = useAuth();

  if (!isElevated) return null;

  function updateLocation(id: string) {
    const params = new URLSearchParams({ ...(id && { location_id: id }) });
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex items-center gap-3">
      <Combobox
        value={locationId}
        options={locations}
        onChange={updateLocation}
        placeholder="All Locations"
        clearLabel="All Locations"
        isLoading={isLoading}
        className="sm:w-56"
      />
    </div>
  );
}
