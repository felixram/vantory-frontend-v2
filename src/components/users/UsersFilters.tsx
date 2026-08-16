"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { useLocations } from "@/hooks/useLocations";
import { FilterSelect } from "@/components/products/FilterSelect";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";

const ROLE_OPTIONS = [
  { id: "ADMIN", name: "Admin" },
  { id: "MANAGER", name: "Manager" },
  { id: "USER", name: "User" },
];

const STATUS_OPTIONS = [
  { id: "ACTIVE", name: "Active" },
  { id: "INACTIVE", name: "Inactive" },
];

interface UsersFiltersProps {
  search: string;
  role: string;
  status: string;
  location: string;
  /** When set, the sidebar has a location locked — show that instead of the Locations picker. */
  lockedLocationName?: string | null;
}

export function UsersFilters({ search, role, status, location, lockedLocationName }: UsersFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locations } = useLocations();
  const [searchValue, setSearchValue] = useState(search);

  function updateParams(next: { search?: string; role?: string; status?: string; location?: string }) {
    const params = new URLSearchParams({
      ...(search && { search }),
      ...(role && { role }),
      ...(status && { status }),
      ...(location && { location }),
      ...next,
    });
    for (const key of ["search", "role", "status", "location"]) {
      if (!params.get(key)) params.delete(key);
    }
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  const debouncedSearch = useDebouncedCallback((value: string) => {
    updateParams({ search: value });
  }, 300);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative flex-1 sm:min-w-[220px]">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchValue}
          onChange={(e) => {
            setSearchValue(e.target.value);
            debouncedSearch(e.target.value);
          }}
          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <FilterSelect label="Roles" value={role} options={ROLE_OPTIONS} onChange={(id) => updateParams({ role: id })} />
        <FilterSelect
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(id) => updateParams({ status: id })}
        />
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
      </div>
    </div>
  );
}
