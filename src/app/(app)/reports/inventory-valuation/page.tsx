import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { Gem, ShieldAlert, Wallet, Layers, PieChart } from "lucide-react";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { InventoryValuationFilters } from "@/components/reports/InventoryValuationFilters";
import { ValuationBreakdownTable, type ValuationBreakdownRow } from "@/components/reports/ValuationBreakdownTable";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/dashboardHelpers";

interface InventoryValuationPageProps {
  searchParams: Promise<{ location?: string; category?: string }>;
}

/**
 * inventoryValuation is strictAdminProcedure server-side (ADMIN only, not
 * the misleadingly-named adminProcedure which actually means "elevated" —
 * ADMIN or MANAGER) — this is tenant-wide financial data MANAGER shouldn't
 * see, so gate on a literal role === "ADMIN" check here to match.
 *
 * Shows all three breakdown dimensions (location/category/product) as tabs
 * instead of v1's single filter-driven "drill" view that hid two of the
 * three at any given time behind a non-obvious interaction.
 */
export default async function InventoryValuationPage({ searchParams }: InventoryValuationPageProps) {
  const params = await searchParams;
  const location = params.location ?? "";
  const category = params.category ?? "";
  const lockedLocationId = await getSelectedLocationId();
  const effectiveLocationId = lockedLocationId ?? location;

  const trpc = createServerTrpc();

  let currentUser;
  try {
    currentUser = await trpc.auth.current.query();
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  if (currentUser.role !== "ADMIN") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <ShieldAlert className="h-10 w-10 text-zinc-700" />
        <p className="text-sm text-zinc-400">You don&apos;t have permission to access this page.</p>
      </div>
    );
  }

  let data;
  let lockedLocationName: string | null = null;
  try {
    [data, lockedLocationName] = await Promise.all([
      trpc.report.inventoryValuation.query({
        location_id: effectiveLocationId || undefined,
        category_id: category || undefined,
      }),
      lockedLocationId ? trpc.location.getById.query({ id: lockedLocationId }).then((loc: { name: string }) => loc.name) : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const avgValue = data.total_items > 0 ? data.total_value / data.total_items : 0;

  const byLocation: ValuationBreakdownRow[] = data.by_location.map((row: (typeof data.by_location)[number]) => ({
    id: row.location_id,
    name: row.location_name,
    countLabel: `${row.item_count.toLocaleString()} ${row.item_count === 1 ? "item" : "items"}`,
    totalValue: row.total_value,
    percentage: row.percentage,
  }));

  const byCategory: ValuationBreakdownRow[] = data.by_category.map((row: (typeof data.by_category)[number]) => ({
    id: row.category_id,
    name: row.category_name,
    countLabel: `${row.item_count.toLocaleString()} ${row.item_count === 1 ? "item" : "items"}`,
    totalValue: row.total_value,
    percentage: row.percentage,
  }));

  const byProduct: ValuationBreakdownRow[] = data.by_product.map((row: (typeof data.by_product)[number]) => ({
    id: row.product_id,
    name: row.product_name,
    countLabel: row.unit_name ? `${row.qty.toLocaleString()} ${row.unit_name}` : row.qty.toLocaleString(),
    totalValue: row.total_value,
    percentage: row.percentage,
  }));

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center gap-3">
        <DetailBackButton fallbackHref="/reports" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10">
          <Gem className="h-5 w-5 text-emerald-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Inventory Valuation</h1>
          <p className="text-sm text-zinc-500">Asset value distribution by location, category, and product</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <Wallet className="h-3.5 w-3.5 text-emerald-400" />
            Total Value
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-emerald-400">{formatCurrency(data.total_value, data.currency)}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <Layers className="h-3.5 w-3.5 text-zinc-400" />
            Total Items
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-white">{data.total_items.toLocaleString()}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <PieChart className="h-3.5 w-3.5 text-zinc-400" />
            Average Value
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-white">{formatCurrency(avgValue, data.currency)}</p>
        </div>
      </div>

      <InventoryValuationFilters location={location} category={category} lockedLocationName={lockedLocationName} />

      <Tabs defaultValue="location">
        <TabsList className="w-full max-w-md sm:w-auto">
          <TabsTrigger value="location">By Location</TabsTrigger>
          <TabsTrigger value="category">By Category</TabsTrigger>
          <TabsTrigger value="product">By Product</TabsTrigger>
        </TabsList>

        <TabsContent value="location" className="pt-6">
          <ValuationBreakdownTable rows={byLocation} nameHeader="Location" currency={data.currency} />
        </TabsContent>
        <TabsContent value="category" className="pt-6">
          <ValuationBreakdownTable rows={byCategory} nameHeader="Category" currency={data.currency} />
        </TabsContent>
        <TabsContent value="product" className="pt-6">
          <ValuationBreakdownTable rows={byProduct} nameHeader="Product" currency={data.currency} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
