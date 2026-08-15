import { AlertTriangle, Trophy, Gem, BarChart3 } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { ReportCard } from "@/components/reports/ReportCard";
import { formatCurrency } from "@/lib/dashboardHelpers";

/**
 * Slim index of the reports actually worth a dedicated page. Low Stock
 * already lives under Stock (/stock/low-stock) — linked here rather than
 * duplicated. Inventory Valuation is adminProcedure server-side, so it's
 * gated on isAdmin specifically, not the looser isElevated (ADMIN+MANAGER)
 * v1 used, which let a MANAGER see the card and then get a FORBIDDEN.
 */
// No searchParams/dynamic route segment on this page to implicitly signal
// per-request rendering, so Next tries to statically prerender it and fails
// on cookies() access inside createServerTrpc() — force dynamic explicitly.
export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const trpc = createServerTrpc();
  const lockedLocationId = await getSelectedLocationId();

  let currentUser;
  let lowStock;
  let supplierPerf;
  let valuation: { total_value: number } | null = null;
  try {
    currentUser = await trpc.auth.current.query();
    const isAdmin = currentUser.role === "ADMIN";

    [lowStock, supplierPerf, valuation] = await Promise.all([
      trpc.report.lowStockReport.query({ location_id: lockedLocationId ?? undefined, limit: 1 }),
      trpc.report.supplierPerformance.query({ location_id: lockedLocationId ?? undefined, period: "month", limit: 500 }),
      isAdmin
        ? trpc.report.inventoryValuation.query({ location_id: lockedLocationId ?? undefined })
        : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/login");
    }
    throw error;
  }

  const isAdmin = currentUser.role === "ADMIN";
  const supplierCount = supplierPerf.suppliers.length;
  const avgCompletionRate =
    supplierCount > 0
      ? supplierPerf.suppliers.reduce((sum, s) => sum + (s.total_orders > 0 ? (s.completed_orders / s.total_orders) * 100 : 0), 0) / supplierCount
      : 0;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <BarChart3 className="h-5 w-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Reports</h1>
          <p className="text-sm text-zinc-500">Insights into stock, suppliers, and inventory value</p>
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${isAdmin ? "lg:grid-cols-3" : ""}`}>
        <ReportCard
          href="/stock/low-stock"
          title="Low Stock Alert"
          description="Items below minimum levels"
          icon={AlertTriangle}
          metricValue={lowStock.critical_count.toLocaleString()}
          metricLabel="Critical Items"
          valueClassName={lowStock.critical_count > 0 ? "text-rose-400" : "text-white"}
        />

        <ReportCard
          href="/reports/supplier-performance"
          title="Supplier Performance"
          description="Completion rates & reliability"
          icon={Trophy}
          metricValue={`${avgCompletionRate.toFixed(0)}%`}
          metricLabel="Avg Completion (Month)"
          valueClassName={avgCompletionRate >= 90 ? "text-emerald-400" : avgCompletionRate >= 70 ? "text-amber-400" : "text-rose-400"}
        />

        {isAdmin && valuation && (
          <ReportCard
            href="/reports/inventory-valuation"
            title="Inventory Valuation"
            description="Total inventory value"
            icon={Gem}
            metricValue={formatCurrency(valuation.total_value)}
            metricLabel="Total Value"
            valueClassName="text-emerald-400"
          />
        )}
      </div>
    </div>
  );
}
