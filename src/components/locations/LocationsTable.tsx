import { Building2 } from "lucide-react";
import type { RouterOutputs } from "@/lib/trpc";
import { LocationRowActions } from "./LocationRowActions";

// getAll's output type is a union because its `columns` param makes the
// select conditional — every component here always calls it without
// `columns`, so derive the real shape from getById instead (unconditional,
// no such union), same reasoning as SuppliersTable.tsx/CategoriesTable.tsx.
export type Location = Omit<
  RouterOutputs["location"]["getById"],
  "stock_items_count" | "total_quantity" | "defaultPurchaseTaxRate" | "defaultSalesTaxRate"
>;

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

function StatusBadge({ deletedAt, active }: { deletedAt: string | Date | null; active: boolean | null }) {
  if (deletedAt) {
    return (
      <span className="inline-flex items-center rounded-lg bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-400 ring-1 ring-inset ring-rose-500/25">
        Deleted
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        active
          ? "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25"
          : "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

export function LocationsTable({ locations }: { locations: Location[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <table className="w-full table-fixed text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-800/60">
            <th className={`w-[28%] pl-5 pr-3 ${HEAD_CELL}`}>Name</th>
            <th className={`w-24 px-3 ${HEAD_CELL}`}>Status</th>
            <th className={`hidden truncate px-3 sm:table-cell ${HEAD_CELL}`}>Address</th>
            <th className={`hidden truncate px-3 lg:table-cell ${HEAD_CELL}`}>City</th>
            <th className="w-12 pl-3 pr-3 sm:pr-5" />
          </tr>
        </thead>
        <tbody>
          {locations.map((location) => (
            <tr
              key={location.id}
              className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
            >
              <td className={`pl-5 pr-3 ${CELL}`}>
                <span className="block truncate font-medium text-white" title={location.name}>
                  {location.name}
                </span>
                <span className="block truncate text-[11px] text-zinc-600 sm:hidden">{location.address}</span>
              </td>
              <td className={`px-3 ${CELL}`}>
                <StatusBadge deletedAt={location.deletedAt} active={location.active} />
              </td>
              <td className={`hidden px-3 text-zinc-400 sm:table-cell ${CELL}`}>
                <span className="block truncate" title={location.address}>
                  {location.address}
                </span>
              </td>
              <td className={`hidden px-3 text-zinc-400 lg:table-cell ${CELL}`}>{location.city || "—"}</td>
              <td className="py-2 pl-3 pr-3 sm:pr-5">
                <LocationRowActions location={location} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LocationsEmptyState({ search }: { search?: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <Building2 className="h-6 w-6 text-zinc-600" />
      </div>
      {search ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No locations found matching &quot;{search}&quot;</p>
          <p className="mt-1 text-xs text-zinc-600">Try adjusting your search terms</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No locations yet</p>
          <p className="mt-1 text-xs text-zinc-600">Add your first location to get started</p>
        </>
      )}
    </div>
  );
}
