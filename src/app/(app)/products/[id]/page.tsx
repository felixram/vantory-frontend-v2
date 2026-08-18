import Link from "next/link";
import { Package } from "lucide-react";
import { redirect, notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { ProductDetailTabs } from "@/components/products/ProductDetailTabs";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { CopyableText } from "@/components/ui/copyable-text";
import type { StockListItem } from "@/types/stock";

const ELEVATED_ROLES = new Set(["ADMIN", "MANAGER"]);
const PRICE_HISTORY_PAGE_SIZE = 20;

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}

function formatUnitPrice(prices: { unit_name: string; price: number; is_entered_unit: boolean }[] | null | undefined) {
  if (!prices || prices.length === 0) return null;
  return prices.find((p) => p.is_entered_unit) ?? prices[0];
}

export default async function ProductDetailPage({ params, searchParams }: ProductDetailPageProps) {
  const { id } = await params;
  const { tab } = await searchParams;
  const trpc = createServerTrpc();

  // One request to know the role, before deciding whether the two
  // admin-only queries below are even worth firing.
  let isElevated = false;
  try {
    const user = await trpc.auth.current.query();
    isElevated = !!user?.role && ELEVATED_ROLES.has(user.role);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  let product;
  try {
    product = await trpc.product.getById.query({ id });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  const [priceHistory, costAnalysis] = isElevated
    ? await Promise.all([
        trpc.product.getPriceHistory.query({ product_id: id, limit: PRICE_HISTORY_PAGE_SIZE, offset: 0 }),
        trpc.product.getCostAnalysis.query({ product_id: id }).catch((error: unknown) => {
          // No pricing history yet is a normal state for a brand-new
          // product, not a page-breaking error.
          if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") return null;
          throw error;
        }),
      ])
    : [null, null];

  // Unlike price history / cost analysis, stock visibility isn't
  // role-gated — every role can see where a product is stocked. v1 never
  // showed this on the product page at all.
  const stockByLocation = await trpc.stock.getAll.query({ product_id: id, mode: "list", limit: 100 });

  const costPrice = formatUnitPrice(product.calculatedPrices?.cost);
  const sellingPrice = formatUnitPrice(product.calculatedPrices?.selling);
  const margin =
    costPrice && sellingPrice && costPrice.price > 0
      ? (((sellingPrice.price - costPrice.price) / costPrice.price) * 100).toFixed(1)
      : null;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <DetailBackButton fallbackHref="/products" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <Package className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">{product.name}</h1>
          {product.sku ? (
            <CopyableText value={product.sku} label="SKU" className="font-mono text-sm text-zinc-500" />
          ) : (
            <p className="font-mono text-sm text-zinc-500">No SKU</p>
          )}
        </div>
        {product.category && (
          <span className="ml-auto hidden flex-shrink-0 rounded-lg border border-zinc-700/60 bg-zinc-800/50 px-3 py-1 text-xs font-medium text-zinc-300 sm:block">
            {product.category.name}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Product Information</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Units</dt>
              <dd className="text-right text-zinc-300">{product.unit.join(", ") || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Default Unit</dt>
              <dd className="text-zinc-300">{product.defaultUnit || "—"}</dd>
            </div>
            {product.version?.description && (
              <div>
                <dt className="mb-1 text-zinc-500">Description</dt>
                <dd className="text-zinc-300">{product.version.description}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Pricing</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Cost Price</dt>
              <dd className="font-mono text-zinc-300 tabular-nums">
                {costPrice ? `$${costPrice.price.toFixed(2)} / ${costPrice.unit_name}` : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Selling Price</dt>
              <dd className="font-mono text-cyan-300 tabular-nums">
                {sellingPrice ? `$${sellingPrice.price.toFixed(2)} / ${sellingPrice.unit_name}` : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Margin</dt>
              <dd
                className={`font-mono tabular-nums ${
                  margin === null ? "text-zinc-500" : Number(margin) >= 0 ? "text-emerald-400" : "text-red-400"
                }`}
              >
                {margin !== null ? `${margin}%` : "—"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5 md:col-span-2">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Category &amp; Supplier</h2>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div className="flex justify-between gap-4 sm:block sm:space-y-1">
              <dt className="text-zinc-500">Category</dt>
              <dd className="text-zinc-300">{product.category?.name ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4 sm:block sm:space-y-1">
              <dt className="text-zinc-500">Supplier</dt>
              <dd>
                {product.supplier ? (
                  <Link href={`/suppliers/${product.supplier.id}`} className="text-cyan-400 hover:underline">
                    {product.supplier.name}
                  </Link>
                ) : (
                  <span className="text-zinc-300">—</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <ProductDetailTabs
        productId={id}
        isElevated={isElevated}
        initialTab={
          tab === "cost-analysis" || tab === "price-history" || tab === "stock"
            ? tab
            : isElevated
              ? "price-history"
              : "stock"
        }
        priceHistory={priceHistory}
        costAnalysis={costAnalysis}
        priceHistoryPageSize={PRICE_HISTORY_PAGE_SIZE}
        stockByLocation={stockByLocation.stocks as StockListItem[]}
      />
    </div>
  );
}
