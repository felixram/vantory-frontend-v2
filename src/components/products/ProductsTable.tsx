import { Package } from "lucide-react";
import type { RouterOutputs } from "@/lib/trpc";
import { CopyableText } from "@/components/ui/copyable-text";
import { ProductRowActions } from "./ProductRowActions";

export type Product = RouterOutputs["product"]["getAll"]["products"][number];

function formatPrice(prices: Product["calculatedPrices"]) {
  if (!prices?.cost) return "—";
  const entered = prices.cost.find((p) => p.is_entered_unit) ?? prices.cost[0];
  if (!entered) return "—";
  return `$${entered.price.toFixed(2)} / ${entered.unit_name}`;
}

function formatSellingPrice(prices: Product["calculatedPrices"]) {
  if (!prices?.selling) return "—";
  const entered = prices.selling.find((p) => p.is_entered_unit) ?? prices.selling[0];
  if (!entered) return "—";
  return `$${entered.price.toFixed(2)} / ${entered.unit_name}`;
}

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

export function ProductsTable({ products }: { products: Product[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <table className="w-full table-fixed text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-800/60">
            <th className={`hidden pl-5 pr-3 lg:table-cell lg:w-28 ${HEAD_CELL}`}>SKU</th>
            <th className={`w-[38%] pl-3 pr-3 sm:w-[30%] sm:pl-5 md:w-1/4 ${HEAD_CELL}`}>Name</th>
            <th className={`truncate px-3 ${HEAD_CELL}`}>Category</th>
            <th className={`truncate px-3 ${HEAD_CELL}`}>Supplier</th>
            <th className={`hidden px-3 sm:table-cell sm:w-28 ${HEAD_CELL}`}>Cost Price</th>
            <th className={`hidden px-3 lg:table-cell lg:w-28 ${HEAD_CELL}`}>Selling Price</th>
            <th className="w-12 pl-3 pr-3 sm:pr-5" />
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr
              key={product.id}
              className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
            >
              <td className={`hidden pl-5 pr-3 font-mono text-xs text-zinc-500 lg:table-cell ${CELL}`}>
                {product.sku ? (
                  <CopyableText value={product.sku} label="SKU" className="truncate" />
                ) : (
                  "—"
                )}
              </td>
              <td className={`pl-3 pr-3 sm:pl-5 ${CELL}`}>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-medium text-white" title={product.name}>
                    {product.name}
                  </span>
                  {product.sku ? (
                    <CopyableText
                      value={product.sku}
                      label="SKU"
                      className="truncate font-mono text-[11px] text-zinc-600 lg:hidden"
                    />
                  ) : (
                    <span className="truncate font-mono text-[11px] text-zinc-600 lg:hidden">—</span>
                  )}
                </div>
              </td>
              <td className={`px-3 ${CELL}`}>
                {product.category ? (
                  <span
                    className="block max-w-full truncate rounded-lg border border-zinc-700/60 bg-zinc-800/50 px-2.5 py-0.5 text-xs font-medium text-zinc-300"
                    title={product.category.name}
                  >
                    {product.category.name}
                  </span>
                ) : (
                  <span className="text-xs text-zinc-600">—</span>
                )}
              </td>
              <td className={`px-3 text-zinc-400 ${CELL}`}>
                <span className="block truncate" title={product.supplier?.name}>
                  {product.supplier?.name ?? "—"}
                </span>
              </td>
              <td className={`hidden px-3 font-mono text-xs text-zinc-300 tabular-nums sm:table-cell ${CELL}`}>
                {formatPrice(product.calculatedPrices)}
              </td>
              <td className={`hidden px-3 font-mono text-xs text-cyan-300 tabular-nums lg:table-cell ${CELL}`}>
                {formatSellingPrice(product.calculatedPrices)}
              </td>
              <td className="py-2 pl-3 pr-3 sm:pr-5">
                <ProductRowActions product={product} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProductsEmptyState({ search, isFiltered }: { search?: string; isFiltered?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <Package className="h-6 w-6 text-zinc-600" />
      </div>
      {search ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No products found matching &quot;{search}&quot;</p>
          <p className="mt-1 text-xs text-zinc-600">Try adjusting your search terms</p>
        </>
      ) : isFiltered ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No products match these filters</p>
          <p className="mt-1 text-xs text-zinc-600">Try a different category or supplier</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No products yet</p>
          <p className="mt-1 text-xs text-zinc-600">Add your first product to get started</p>
        </>
      )}
    </div>
  );
}
