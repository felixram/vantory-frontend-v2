import { Percent } from "lucide-react";
import type { RouterOutputs } from "@/lib/trpc";
import { TaxRateRowActions } from "./TaxRateRowActions";

// getById's output is augmented with usage counts that getAll's rows don't
// carry — the table only ever renders getAll's rows, so derive the shared
// row type from getById and drop the field it alone adds (matching
// CategoriesTable.tsx's identical reasoning for its own Omit).
export type TaxRate = Omit<RouterOutputs["taxRate"]["getById"], "usage">;

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

const TYPE_LABELS: Record<string, string> = {
  purchase: "Purchase",
  sales: "Sales",
  both: "Both",
};

function TypeBadge({ type }: { type: string }) {
  return (
    <span className="inline-flex items-center rounded-lg bg-zinc-800/60 px-2.5 py-0.5 text-xs font-medium text-zinc-400 ring-1 ring-inset ring-zinc-700/60">
      {TYPE_LABELS[type] ?? type}
    </span>
  );
}

// Only ever rendered on /tax-rates, which is gated to ADMIN/MANAGER at the
// page level (mirroring count/admin/page.tsx) — no separate "read-only"
// variant needed here, unlike some list tables elsewhere in the app.
export function TaxRatesTable({ taxRates }: { taxRates: TaxRate[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <table className="w-full table-fixed text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-800/60">
            <th className={`w-[40%] pl-5 pr-3 ${HEAD_CELL}`}>Name</th>
            <th className={`w-[20%] px-3 ${HEAD_CELL}`}>Rate</th>
            <th className={`w-[25%] px-3 ${HEAD_CELL}`}>Applies To</th>
            <th className="w-12 pl-3 pr-3 sm:pr-5" />
          </tr>
        </thead>
        <tbody>
          {taxRates.map((taxRate) => (
            <tr
              key={taxRate.id}
              className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
            >
              <td className={`pl-5 pr-3 ${CELL}`}>
                <span className="block truncate font-medium text-white" title={taxRate.name}>
                  {taxRate.name}
                </span>
              </td>
              <td className={`px-3 font-mono text-sm tabular-nums text-cyan-400 ${CELL}`}>{taxRate.rate}%</td>
              <td className={`px-3 ${CELL}`}>
                <TypeBadge type={taxRate.type} />
              </td>
              <td className="py-2 pl-3 pr-3 sm:pr-5">
                <TaxRateRowActions taxRate={taxRate} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TaxRatesEmptyState({ search }: { search?: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <Percent className="h-6 w-6 text-zinc-600" />
      </div>
      {search ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No tax rates found matching &quot;{search}&quot;</p>
          <p className="mt-1 text-xs text-zinc-600">Try adjusting your search terms</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No tax rates yet</p>
          <p className="mt-1 text-xs text-zinc-600">Add your first tax rate to get started</p>
        </>
      )}
    </div>
  );
}
