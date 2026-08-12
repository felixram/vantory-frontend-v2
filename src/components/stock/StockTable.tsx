import { Boxes } from "lucide-react";
import type { StockListItem } from "@/types/stock";
import { StockStatusBadge } from "@/components/stock/StockStatusBadge";
import { StockRowActions } from "@/components/stock/StockRowActions";

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

/** Qty in `display_unit` when the row has one and a resolved conversion factor (qty is stored in base units), otherwise the raw base-unit qty with the product's base unit name. */
function formatQty(stock: StockListItem): string {
  if (stock.display_unit && stock.displayConversionFactor) {
    const converted = stock.qty / stock.displayConversionFactor;
    return `${converted} ${stock.display_unit}`;
  }
  return stock.product?.baseUnitName ? `${stock.qty} ${stock.product.baseUnitName}` : String(stock.qty);
}

function formatLevel(value: number | null, baseUnitName: string | null | undefined): string {
  if (value == null) return "—";
  return baseUnitName ? `${value} ${baseUnitName}` : String(value);
}

export function StockTable({ stocks, archived }: { stocks: StockListItem[]; archived: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <table className="w-full table-fixed text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-800/60">
            <th className={`w-[26%] pl-5 pr-3 ${HEAD_CELL}`}>Product</th>
            <th className={`hidden truncate px-3 sm:table-cell sm:w-[16%] ${HEAD_CELL}`}>Location</th>
            <th className={`w-24 px-3 ${HEAD_CELL}`}>Qty</th>
            <th className={`w-28 px-3 ${HEAD_CELL}`}>Status</th>
            <th className={`hidden px-3 lg:table-cell lg:w-28 ${HEAD_CELL}`}>Minimum</th>
            <th className={`hidden px-3 lg:table-cell lg:w-28 ${HEAD_CELL}`}>Par</th>
            <th className="w-12 pl-3 pr-3 sm:pr-5" />
          </tr>
        </thead>
        <tbody>
          {stocks.map((stock) => (
            <tr
              key={stock.id}
              className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
            >
              <td className={`pl-5 pr-3 ${CELL}`}>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-medium text-white" title={stock.product?.name ?? undefined}>
                    {stock.product?.name ?? "Unknown product"}
                  </span>
                  <span className="truncate font-mono text-[11px] text-zinc-600">
                    {stock.product?.sku ?? "—"}
                  </span>
                </div>
              </td>
              <td className={`hidden truncate px-3 text-zinc-400 sm:table-cell ${CELL}`}>
                <span className="block truncate" title={stock.location?.name ?? undefined}>
                  {stock.location?.name ?? "—"}
                </span>
              </td>
              <td className={`px-3 font-mono text-xs text-zinc-300 tabular-nums ${CELL}`}>{formatQty(stock)}</td>
              <td className={`px-3 ${CELL}`}>
                <StockStatusBadge status={stock.status} />
              </td>
              <td className={`hidden px-3 font-mono text-xs text-zinc-400 tabular-nums lg:table-cell ${CELL}`}>
                {formatLevel(stock.minimumStockLevel, stock.product?.baseUnitName)}
              </td>
              <td className={`hidden px-3 font-mono text-xs text-zinc-400 tabular-nums lg:table-cell ${CELL}`}>
                {formatLevel(stock.parLevel, stock.product?.baseUnitName)}
              </td>
              <td className="py-2 pl-3 pr-3 sm:pr-5">
                <StockRowActions stock={stock} archived={archived} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StockEmptyState({ search, archived }: { search?: string; archived?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <Boxes className="h-6 w-6 text-zinc-600" />
      </div>
      {search ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No stock found matching &quot;{search}&quot;</p>
          <p className="mt-1 text-xs text-zinc-600">Try adjusting your search or filters</p>
        </>
      ) : archived ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No archived stock records</p>
          <p className="mt-1 text-xs text-zinc-600">Archived stock will show up here</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No stock records yet</p>
          <p className="mt-1 text-xs text-zinc-600">Add stock to start tracking inventory</p>
        </>
      )}
    </div>
  );
}
