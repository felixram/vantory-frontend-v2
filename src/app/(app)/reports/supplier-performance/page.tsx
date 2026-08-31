import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { Trophy, TrendingUp, Users, ShieldAlert } from "lucide-react";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { SupplierPerformanceFilters } from "@/components/reports/SupplierPerformanceFilters";
import { SupplierPerformanceTable, type SupplierPerformanceRow } from "@/components/reports/SupplierPerformanceTable";

type Period = "week" | "month" | "quarter" | "year";
const VALID_PERIODS = new Set<Period>(["week", "month", "quarter", "year"]);

interface SupplierPerformancePageProps {
  searchParams: Promise<{ period?: string; location?: string; currency?: string }>;
}

export default async function SupplierPerformancePage({ searchParams }: SupplierPerformancePageProps) {
  const params = await searchParams;
  const period: Period = VALID_PERIODS.has(params.period as Period) ? (params.period as Period) : "month";
  const location = params.location ?? "";
  const currency = params.currency ?? "";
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

  // supplierPerformance is strictAdminProcedure server-side (ADMIN only) —
  // tenant-wide supplier order data MANAGER shouldn't see.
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
      trpc.report.supplierPerformance.query({
        location_id: effectiveLocationId || undefined,
        currency: currency || undefined,
        period,
        limit: 500,
      }),
      lockedLocationId ? trpc.location.getById.query({ id: lockedLocationId }).then((loc: { name: string }) => loc.name) : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const rows: SupplierPerformanceRow[] = data.suppliers
    .map((s: (typeof data.suppliers)[number]) => ({
      name: s.supplier_name,
      totalOrders: s.total_orders,
      completedOrders: s.completed_orders,
      cancelledOrders: s.cancelled_orders,
      completionRate: s.total_orders > 0 ? (s.completed_orders / s.total_orders) * 100 : 0,
      avgOrderValue: s.average_order_value,
    }))
    .sort((a: SupplierPerformanceRow, b: SupplierPerformanceRow) => b.completionRate - a.completionRate);

  const avgCompletionRate =
    rows.length > 0 ? rows.reduce((sum: number, r: SupplierPerformanceRow) => sum + r.completionRate, 0) / rows.length : 0;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center gap-3">
        <DetailBackButton fallbackHref="/reports" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <Trophy className="h-5 w-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Supplier Performance</h1>
          <p className="text-sm text-zinc-500">Completion rates and reliability, ranked by supplier</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
            Avg Completion Rate
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-emerald-400">{avgCompletionRate.toFixed(1)}%</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <Users className="h-3.5 w-3.5 text-zinc-400" />
            Suppliers
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-white">{rows.length.toLocaleString()}</p>
        </div>
      </div>

      <SupplierPerformanceFilters
        period={period}
        location={location}
        currency={currency || data.currency}
        availableCurrencies={data.available_currencies}
        lockedLocationName={lockedLocationName}
      />

      {data.excluded_count > 0 && (
        <p className="text-xs text-amber-400/80">
          {data.excluded_count} order{data.excluded_count === 1 ? "" : "s"} in other currencies not shown.
        </p>
      )}

      <SupplierPerformanceTable rows={rows} currency={data.currency} />
    </div>
  );
}
