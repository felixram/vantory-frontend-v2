"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { useSuppliers } from "@/hooks/useSuppliers";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { FilterSelect } from "./FilterSelect";

interface ProductFiltersProps {
  search: string;
  category: string;
  supplier: string;
}

export function ProductFilters({ search, category, supplier }: ProductFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { categories } = useCategories();
  const { suppliers } = useSuppliers();
  const [searchValue, setSearchValue] = useState(search);

  function updateParams(next: { search?: string; category?: string; supplier?: string }) {
    const params = new URLSearchParams({
      ...(search && { search }),
      ...(category && { category }),
      ...(supplier && { supplier }),
      ...next,
    });
    // Drop any keys that ended up empty, and always reset to page 1
    for (const key of ["search", "category", "supplier"]) {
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
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by name or SKU..."
          value={searchValue}
          onChange={(e) => {
            setSearchValue(e.target.value);
            debouncedSearch(e.target.value);
          }}
          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
        />
      </div>

      <div className="flex gap-3">
        <FilterSelect
          label="Categories"
          value={category}
          options={categories}
          onChange={(id) => updateParams({ category: id })}
        />
        <FilterSelect
          label="Suppliers"
          value={supplier}
          options={suppliers}
          onChange={(id) => updateParams({ supplier: id })}
        />
      </div>
    </div>
  );
}
