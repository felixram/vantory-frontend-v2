import Link from "next/link";
import { FolderTree } from "lucide-react";
import type { RouterOutputs } from "@/lib/trpc";
import { CategoryRowActions } from "./CategoryRowActions";

// getAll's output type is a union because its `columns` param makes the
// select conditional — every component here always calls it without
// `columns`, so derive the real shape from getById instead (unconditional,
// no such union), same reasoning as SuppliersTable.tsx.
export type Category = Omit<RouterOutputs["category"]["getById"], "product_count" | "taxRate">;

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

function TaxExemptBadge({ isExempt }: { isExempt: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        isExempt
          ? "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25"
          : "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60"
      }`}
    >
      {isExempt ? "Tax Exempt" : "Taxable"}
    </span>
  );
}

export function CategoriesTable({ categories }: { categories: Category[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <table className="w-full table-fixed text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-800/60">
            <th className={`w-[30%] pl-5 pr-3 ${HEAD_CELL}`}>Name</th>
            <th className={`hidden truncate px-3 sm:table-cell ${HEAD_CELL}`}>Description</th>
            <th className={`w-28 px-3 ${HEAD_CELL}`}>Tax Status</th>
            <th className="w-12 pl-3 pr-3 sm:pr-5" />
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => (
            <tr
              key={category.id}
              className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
            >
              <td className={`pl-5 pr-3 ${CELL}`}>
                <Link
                  href={`/categories/${category.id}`}
                  className="block truncate font-medium text-white hover:text-cyan-400"
                  title={category.name}
                >
                  {category.name}
                </Link>
                <span className="block truncate text-[11px] text-zinc-600 sm:hidden">
                  {category.description || "—"}
                </span>
              </td>
              <td className={`hidden px-3 text-zinc-400 sm:table-cell ${CELL}`}>
                <span className="block truncate" title={category.description || undefined}>
                  {category.description || "—"}
                </span>
              </td>
              <td className={`px-3 ${CELL}`}>
                <TaxExemptBadge isExempt={category.is_tax_exempt ?? false} />
              </td>
              <td className="py-2 pl-3 pr-3 sm:pr-5">
                <CategoryRowActions category={category} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CategoriesEmptyState({ search }: { search?: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <FolderTree className="h-6 w-6 text-zinc-600" />
      </div>
      {search ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No categories found matching &quot;{search}&quot;</p>
          <p className="mt-1 text-xs text-zinc-600">Try adjusting your search terms</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No categories yet</p>
          <p className="mt-1 text-xs text-zinc-600">Add your first category to get started</p>
        </>
      )}
    </div>
  );
}
