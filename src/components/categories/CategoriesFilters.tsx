"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";

interface CategoriesFiltersProps {
  search: string;
}

export function CategoriesFilters({ search }: CategoriesFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchValue, setSearchValue] = useState(search);

  function updateParams(next: { search?: string }) {
    const params = new URLSearchParams({
      ...(search && { search }),
      ...next,
    });
    if (!params.get("search")) params.delete("search");
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  const debouncedSearch = useDebouncedCallback((value: string) => {
    updateParams({ search: value });
  }, 300);

  return (
    <div className="relative flex-1 sm:max-w-md">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
      <input
        type="text"
        placeholder="Search by name or description..."
        value={searchValue}
        onChange={(e) => {
          setSearchValue(e.target.value);
          debouncedSearch(e.target.value);
        }}
        className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
      />
    </div>
  );
}
