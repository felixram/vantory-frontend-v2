"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, List, FolderTree } from "lucide-react";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { useAuth } from "@/hooks/useAuth";
import { useLocations } from "@/hooks/useLocations";
import { FilterSelect } from "@/components/products/FilterSelect";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";
import { INVOICE_STATUS, STATUS_STYLES, type InvoiceStatus } from "@/lib/constants/invoiceStatus";
import { cn } from "@/lib/utils";

interface InvoiceStats {
  pendingReview?: number;
  failed?: number;
}

interface InvoicesFiltersProps {
  search: string;
  status: string;
  location: string;
  view: string;
  stats?: InvoiceStats;
  /** When set, the sidebar has a location locked — show that instead of the Locations picker. */
  lockedLocationName?: string | null;
}

const STATUS_TABS: { value: InvoiceStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: INVOICE_STATUS.REVIEW, label: "Review" },
  { value: INVOICE_STATUS.CONFIRMED, label: "Confirmed" },
  { value: INVOICE_STATUS.APPLIED, label: "Applied" },
  { value: INVOICE_STATUS.FAILED, label: "Failed" },
];

function tabCount(value: InvoiceStatus | "", stats?: InvoiceStats): number | undefined {
  if (value === INVOICE_STATUS.REVIEW) return stats?.pendingReview;
  if (value === INVOICE_STATUS.FAILED) return stats?.failed;
  return undefined;
}

export function InvoicesFilters({ search, status, location, view, stats, lockedLocationName }: InvoicesFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isElevated } = useAuth();
  const { locations } = useLocations();
  const [searchValue, setSearchValue] = useState(search);

  function updateParams(next: { search?: string; status?: string; location?: string; view?: string }) {
    const params = new URLSearchParams({
      ...(search && { search }),
      ...(status && { status }),
      ...(location && { location }),
      ...(view && { view }),
      ...next,
    });
    for (const key of ["search", "status", "location", "view"]) {
      if (!params.get(key)) params.delete(key);
    }
    // A supplier drill-in and a specific page only make sense for one list
    // scope — a new filter/view should reset both.
    params.delete("page");
    params.delete("supplier");
    router.replace(`${pathname}?${params.toString()}`);
  }

  const debouncedSearch = useDebouncedCallback((value: string) => {
    updateParams({ search: value });
  }, 300);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {STATUS_TABS.map((tab) => {
          const isActive = status === tab.value;
          const style = tab.value ? STATUS_STYLES[tab.value] : null;
          const count = tabCount(tab.value, stats);

          return (
            <button
              key={tab.value || "all"}
              onClick={() => updateParams({ status: tab.value })}
              className={cn(
                "relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 whitespace-nowrap",
                isActive
                  ? tab.value
                    ? cn(style?.bg, style?.text, "ring-1", style?.border)
                    : "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/30"
                  : "text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300"
              )}
            >
              {tab.label}
              {count != null && count > 0 && (
                <span
                  className={cn(
                    "flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
                    isActive ? (tab.value ? cn(style?.bg, style?.text) : "bg-indigo-500/30 text-indigo-300") : "bg-zinc-800 text-zinc-500"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search by sender, email, file name..."
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value);
              debouncedSearch(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-indigo-500/50"
          />
        </div>

        <ViewToggle value={view === "folders" ? "folders" : "list"} onChange={(v) => updateParams({ view: v })} />

        {isElevated &&
          (lockedLocationName ? (
            <LocationLockedBadge locationName={lockedLocationName} />
          ) : (
            <FilterSelect label="Locations" value={location} options={locations} onChange={(id) => updateParams({ location: id })} />
          ))}
      </div>
    </div>
  );
}

function ViewToggle({ value, onChange }: { value: "list" | "folders"; onChange: (v: "list" | "folders") => void }) {
  const options: { value: "list" | "folders"; label: string; Icon: typeof List }[] = [
    { value: "list", label: "List", Icon: List },
    { value: "folders", label: "Folders", Icon: FolderTree },
  ];
  return (
    <div className="flex h-10 shrink-0 items-center rounded-xl border border-zinc-800 bg-zinc-900/50 p-1">
      {options.map(({ value: v, label, Icon }) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={cn(
            "flex h-full items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors duration-150",
            value === v ? "bg-indigo-500/20 text-indigo-300" : "text-zinc-500 hover:text-zinc-300"
          )}
        >
          <Icon className="h-4 w-4" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
