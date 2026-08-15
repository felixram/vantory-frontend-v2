"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { FilterSelect } from "@/components/products/FilterSelect";

const TYPE_OPTIONS = [
  { id: "both", name: "Both" },
  { id: "purchase", name: "Purchase" },
  { id: "sales", name: "Sales" },
];

interface TaxRatesFiltersProps {
  search: string;
  type: string;
}

export function TaxRatesFilters({ search, type }: TaxRatesFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchValue, setSearchValue] = useState(search);

  function updateParams(next: { search?: string; type?: string }) {
    const params = new URLSearchParams({
      ...(search && { search }),
      ...(type && { type }),
      ...next,
    });
    for (const key of ["search", "type"]) {
      if (!params.get(key)) params.delete(key);
    }
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  const debouncedSearch = useDebouncedCallback((value: string) => {
    updateParams({ search: value });
  }, 300);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1 sm:max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by name..."
          value={searchValue}
          onChange={(e) => {
            setSearchValue(e.target.value);
            debouncedSearch(e.target.value);
          }}
          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
        />
      </div>

      <FilterSelect label="Types" value={type} options={TYPE_OPTIONS} onChange={(id) => updateParams({ type: id })} />
    </div>
  );
}
