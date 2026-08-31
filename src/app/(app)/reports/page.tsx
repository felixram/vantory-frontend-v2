import { AlertTriangle, Trophy, Gem, BarChart3, ClipboardList, ShieldAlert } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { ReportCard } from "@/components/reports/ReportCard";
import { formatCurrency } from "@/lib/dashboardHelpers";

/**
 * Slim index of the reports actually worth a dedicated page. Low Stock
 * already lives under Stock (/stock/low-stock) — linked here rather than
 * duplicated. Reports as a whole are ADMIN-only (strictAdminProcedure
 * server-side, not the misleadingly-named adminProcedure which actually
 * means "elevated" — ADMIN or MANAGER) — surfaces tenant-wide financial
 * figures MANAGER shouldn't see.
 */
// No searchParams/dynamic route segment on this page to implicitly signal
// per-request rendering, so Next tries to statically prerender it and fails
// on cookies() access inside createServerTrpc() — force dynamic explicitly.
export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const trpc = createServerTrpc();
  const lockedLocationId = await getSelectedLocationId();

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

  let lowStock;
  let supplierPerf;
  let poSummary;
  let valuation: { total_value: number; currency?: string } | null = null;
  try {
    [lowStock, supplierPerf, poSummary, valuation] = await Promise.all([
      trpc.report.lowStockReport.query({ location_id: lockedLocationId ?? undefined, limit: 1 }),
      trpc.report.supplierPerformance.query({ location_id: lockedLocationId ?? undefined, period: "month", limit: 500 }),
      // total_orders/total_value are computed from the fetched page, not a
      // true independent count — limit: 500 here matches supplierPerf's
      // same pragmatic "large enough to be the real total" approach above.
      trpc.report.purchaseOrderSummary.query({ location_id: lockedLocationId ?? undefined, limit: 500 }),
      trpc.report.inventoryValuation.query({ location_id: lockedLocationId ?? undefined }),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const supplierCount = supplierPerf.suppliers.length;
  const avgCompletionRate =
    supplierCount > 0
      ? supplierPerf.suppliers.reduce(
          (sum: number, s: (typeof supplierPerf.suppliers)[number]) =>
            sum + (s.total_orders > 0 ? (s.completed_orders / s.total_orders) * 100 : 0),
          0
        ) / supplierCount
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

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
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

        <ReportCard
          href="/reports/po-summary"
          title="PO Summary"
          description="Order volume & value by supplier"
          icon={ClipboardList}
          metricValue={poSummary.total_orders.toLocaleString()}
          metricLabel="Total Orders"
          valueClassName="text-white"
        />

        {valuation && (
          <ReportCard
            href="/reports/inventory-valuation"
            title="Inventory Valuation"
            description="Total inventory value"
            icon={Gem}
            metricValue={formatCurrency(valuation.total_value, valuation.currency)}
            metricLabel="Total Value"
            valueClassName="text-emerald-400"
          />
        )}
      </div>
    </div>
  );
}
