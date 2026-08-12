"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { BarChart3, TrendingDown, TrendingUp, Minus, ChevronRight } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StockStatusBadge } from "@/components/stock/StockStatusBadge";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import type { StockListItem } from "@/types/stock";

type PriceHistory = RouterOutputs["product"]["getPriceHistory"];
type CostAnalysis = RouterOutputs["product"]["getCostAnalysis"];
type VersionRow = PriceHistory["history"][number];

function formatDate(value: unknown) {
  return new Date(value as string).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function versionMargin(version: VersionRow) {
  if (version.sellingPrice == null || version.costPrice <= 0) return null;
  return (((version.sellingPrice - version.costPrice) / version.costPrice) * 100).toFixed(1);
}

function StatCard({ label, value, accent = "text-white" }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={`mt-1 font-mono text-lg tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}

function TrendIcon({ trend }: { trend: CostAnalysis["priceTrend"] }) {
  if (trend === "increasing") return <TrendingUp className="h-4 w-4 text-red-400" />;
  if (trend === "decreasing") return <TrendingDown className="h-4 w-4 text-emerald-400" />;
  return <Minus className="h-4 w-4 text-zinc-500" />;
}

type TabValue = "price-history" | "cost-analysis" | "stock";

interface ProductDetailTabsProps {
  productId: string;
  /** Price History and Cost Analysis are elevated-only (matches product.getPriceHistory/getCostAnalysis, which the page only fetches for elevated roles). Stock is visible to every role — v1 never showed stock on the product page at all. */
  isElevated: boolean;
  initialTab: TabValue;
  priceHistory: PriceHistory | null;
  costAnalysis: CostAnalysis | null;
  priceHistoryPageSize: number;
  stockByLocation: StockListItem[];
}

export function ProductDetailTabs({
  productId,
  isElevated,
  initialTab,
  priceHistory,
  costAnalysis,
  priceHistoryPageSize,
  stockByLocation,
}: ProductDetailTabsProps) {
  const pathname = usePathname();
  const utils = trpc.useUtils();

  // Both tabs' data already arrived with the initial server-rendered page,
  // so switching tabs is local state — no re-fetch. The URL is still kept
  // in sync (so a link to a specific tab is shareable), but via the plain
  // History API rather than next/navigation's router: router.push/replace
  // treats a searchParams change as a new page load, which would re-run
  // the whole server component and refetch everything just to flip a tab.
  const [activeTab, setActiveTab] = useState(initialTab);
  const [versions, setVersions] = useState<VersionRow[]>(priceHistory?.history ?? []);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState((priceHistory?.history.length ?? 0) === priceHistoryPageSize);

  function handleTabChange(value: string) {
    setActiveTab(value as TabValue);
    window.history.replaceState(null, "", `${pathname}?tab=${value}`);
  }

  async function handleLoadMore() {
    setIsLoadingMore(true);
    try {
      const page = await utils.client.product.getPriceHistory.query({
        product_id: productId,
        limit: priceHistoryPageSize,
        offset: versions.length,
      });
      setVersions((prev) => [...prev, ...page.history]);
      setHasMore(page.history.length === priceHistoryPageSize);
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange}>
      <TabsList className="w-full max-w-sm">
        <TabsTrigger value="stock">Stock</TabsTrigger>
        {isElevated && <TabsTrigger value="price-history">Price History</TabsTrigger>}
        {isElevated && <TabsTrigger value="cost-analysis">Cost Analysis</TabsTrigger>}
      </TabsList>

      <TabsContent value="stock" className="mt-4">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          {stockByLocation.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">Not stocked at any location yet</p>
          ) : (
            <ul className="space-y-2">
              {stockByLocation.map((row) => (
                <li key={row.id}>
                  <Link
                    href={`/stock/${row.id}`}
                    className="group flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3 transition-colors duration-150 hover:bg-zinc-800/60"
                  >
                    <span className="min-w-0 truncate text-sm text-zinc-300">{row.location?.name ?? "Unknown location"}</span>
                    <div className="flex flex-shrink-0 items-center gap-3">
                      <span className="font-mono text-xs tabular-nums text-zinc-400">
                        {row.qty} {row.display_unit ?? row.product?.baseUnitName ?? ""}
                      </span>
                      <StockStatusBadge status={row.status} />
                      <ChevronRight className="h-4 w-4 text-zinc-600 transition-colors duration-150 group-hover:text-zinc-400" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </TabsContent>

      {isElevated && (
      <>
      <TabsContent value="price-history" className="mt-4">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          {versions.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">No price history yet</p>
          ) : (
            <ul className="space-y-2">
              {versions.map((version) => {
                const margin = versionMargin(version);
                return (
                  <li
                    key={version.id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 font-mono text-xs text-zinc-400">
                        v{version.versionNumber}
                      </span>
                      <span className="text-xs text-zinc-500">{formatDate(version.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                      <span className="text-zinc-300">${version.costPrice.toFixed(2)}</span>
                      {version.sellingPrice != null && (
                        <span className="text-cyan-300">${version.sellingPrice.toFixed(2)}</span>
                      )}
                      {margin !== null && (
                        <span className={Number(margin) >= 0 ? "text-emerald-400" : "text-red-400"}>{margin}%</span>
                      )}
                    </div>
                  </li>
                );
              })}
              {hasMore && (
                <li>
                  <button
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900/50 py-2 text-xs font-medium text-zinc-400 transition-colors duration-150 hover:bg-zinc-800 hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isLoadingMore ? "Loading..." : "Load more"}
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
      </TabsContent>

      <TabsContent value="cost-analysis" className="mt-4">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          {!costAnalysis ? (
            <p className="py-8 text-center text-sm text-zinc-500">No pricing history to analyze yet</p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard label="Average Cost" value={`$${costAnalysis.averageCostPrice.toFixed(2)}`} />
                <StatCard
                  label="Cost Range"
                  value={`$${costAnalysis.minCostPrice.toFixed(2)}–$${costAnalysis.maxCostPrice.toFixed(2)}`}
                />
                <StatCard
                  label="Last Purchase"
                  value={costAnalysis.lastPurchasePrice != null ? `$${costAnalysis.lastPurchasePrice.toFixed(2)}` : "—"}
                />
                <StatCard label="Variance" value={`${costAnalysis.variance.toFixed(1)}%`} />
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3">
                <BarChart3 className="h-4 w-4 text-violet-400" />
                <span className="text-sm text-zinc-300">Price trend:</span>
                <span className="flex items-center gap-1.5 text-sm font-medium capitalize text-white">
                  <TrendIcon trend={costAnalysis.priceTrend} />
                  {costAnalysis.priceTrend}
                </span>
                <span className="ml-auto text-xs text-zinc-500">{costAnalysis.product.versionCount} versions</span>
              </div>
            </div>
          )}
        </div>
      </TabsContent>
      </>
      )}
    </Tabs>
  );
}
