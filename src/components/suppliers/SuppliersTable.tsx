import Link from "next/link";
import { Truck } from "lucide-react";
import type { RouterOutputs } from "@/lib/trpc";
import { SupplierRowActions } from "./SupplierRowActions";

// getAll's output type is a union because its `columns` param makes the
// select conditional (a lightweight {id,name} mode for dropdowns vs. the
// full row) — TypeScript can't narrow that by the input value actually
// passed at each call site. Every component here always calls it without
// `columns`, so derive the real shape from getById instead, which is
// unconditional and has no such union.
export type Supplier = Omit<RouterOutputs["supplier"]["getById"], "product_count" | "purchase_order_count">;

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

function TypeBadge({ type }: { type: string }) {
  const isPrimary = type === "PRIMARY";
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        isPrimary
          ? "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25"
          : "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60"
      }`}
    >
      {isPrimary ? "Primary" : "Secondary"}
    </span>
  );
}

export function SuppliersTable({ suppliers }: { suppliers: Supplier[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <table className="w-full table-fixed text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-800/60">
            <th className={`w-[30%] pl-5 pr-3 ${HEAD_CELL}`}>Name</th>
            <th className={`w-24 px-3 ${HEAD_CELL}`}>Type</th>
            <th className={`hidden truncate px-3 sm:table-cell ${HEAD_CELL}`}>Contact</th>
            <th className={`hidden truncate px-3 lg:table-cell ${HEAD_CELL}`}>Phone</th>
            <th className={`hidden truncate px-3 xl:table-cell ${HEAD_CELL}`}>Email</th>
            <th className="w-12 pl-3 pr-3 sm:pr-5" />
          </tr>
        </thead>
        <tbody>
          {suppliers.map((supplier) => (
            <tr
              key={supplier.id}
              className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
            >
              <td className={`pl-5 pr-3 ${CELL}`}>
                <Link
                  href={`/suppliers/${supplier.id}`}
                  className="block truncate font-medium text-white hover:text-cyan-400"
                  title={supplier.name}
                >
                  {supplier.name}
                </Link>
                <span className="block truncate text-[11px] text-zinc-600 sm:hidden">{supplier.contact_name}</span>
              </td>
              <td className={`px-3 ${CELL}`}>
                <TypeBadge type={supplier.supplier_type ?? "PRIMARY"} />
              </td>
              <td className={`hidden px-3 text-zinc-400 sm:table-cell ${CELL}`}>
                <span className="block truncate" title={supplier.contact_name}>
                  {supplier.contact_name}
                </span>
              </td>
              <td className={`hidden px-3 font-mono text-xs text-zinc-400 lg:table-cell ${CELL}`}>
                {supplier.phone || "—"}
              </td>
              <td className={`hidden px-3 text-xs text-zinc-400 xl:table-cell ${CELL}`}>
                <span className="block truncate" title={supplier.email || undefined}>
                  {supplier.email || "—"}
                </span>
              </td>
              <td className="py-2 pl-3 pr-3 sm:pr-5">
                <SupplierRowActions supplier={supplier} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SuppliersEmptyState({ search, isFiltered }: { search?: string; isFiltered?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <Truck className="h-6 w-6 text-zinc-600" />
      </div>
      {search ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No suppliers found matching &quot;{search}&quot;</p>
          <p className="mt-1 text-xs text-zinc-600">Try adjusting your search terms</p>
        </>
      ) : isFiltered ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No suppliers match these filters</p>
          <p className="mt-1 text-xs text-zinc-600">Try a different type</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No suppliers yet</p>
          <p className="mt-1 text-xs text-zinc-600">Add your first supplier to get started</p>
        </>
      )}
    </div>
  );
}
