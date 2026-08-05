import { Package } from "lucide-react";
import type { RouterOutputs } from "@/lib/trpc";

type Product = RouterOutputs["product"]["getAll"]["products"][number];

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

export function ProductsTable({ products }: { products: Product[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60">
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">SKU</th>
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">Name</th>
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">Category</th>
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">Supplier</th>
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">Cost Price</th>
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">Selling Price</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr
                key={product.id}
                className="border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30"
              >
                <td className="px-5 py-3 font-mono text-xs text-zinc-500">{product.sku || "—"}</td>
                <td className="px-5 py-3 font-medium text-white">{product.name}</td>
                <td className="px-5 py-3">
                  {product.category ? (
                    <span className="inline-flex items-center rounded-lg border border-zinc-700/60 bg-zinc-800/50 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
                      {product.category.name}
                    </span>
                  ) : (
                    <span className="text-xs text-zinc-600">—</span>
                  )}
                </td>
                <td className="px-5 py-3 text-zinc-400">{product.supplier?.name ?? "—"}</td>
                <td className="px-5 py-3 font-mono text-xs text-zinc-300 tabular-nums">
                  {formatPrice(product.calculatedPrices)}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-cyan-300 tabular-nums">
                  {formatSellingPrice(product.calculatedPrices)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
