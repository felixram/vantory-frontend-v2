"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLocations } from "@/hooks/useLocations";
import { useCategories } from "@/hooks/useCategories";
import { FilterSelect } from "@/components/products/FilterSelect";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";

interface InventoryValuationFiltersProps {
  location: string;
  category: string;
  /** When set, the sidebar has a location locked — show that instead of the Locations picker. */
  lockedLocationName?: string | null;
}

export function InventoryValuationFilters({ location, category, lockedLocationName }: InventoryValuationFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locations } = useLocations();
  const { categories } = useCategories();

  function updateParams(next: { location?: string; category?: string }) {
    const params = new URLSearchParams({
      ...(location && { location }),
      ...(category && { category }),
      ...next,
    });
    for (const key of ["location", "category"]) {
      if (!params.get(key)) params.delete(key);
    }
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {lockedLocationName ? (
        <LocationLockedBadge locationName={lockedLocationName} />
      ) : (
        <FilterSelect label="Locations" value={location} options={locations} onChange={(id) => updateParams({ location: id })} />
      )}
      <FilterSelect label="Categories" value={category} options={categories} onChange={(id) => updateParams({ category: id })} />
    </div>
  );
}
