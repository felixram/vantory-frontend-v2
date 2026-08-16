import { AlertTriangle, TriangleAlert, PackageMinus } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { LowStockReportFilters } from "@/components/stock/LowStockReportFilters";
import { LowStockReportTable, LowStockReportEmptyState, type LowStockReportItem } from "@/components/stock/LowStockReportTable";
import { LowStockReportPagination } from "@/components/stock/LowStockReportPagination";

const PAGE_SIZE = 50;

interface LowStockPageProps {
  searchParams: Promise<{ location_id?: string; page?: string }>;
}

/**
 * Items at or below their configured minimum stock level, sorted
 * critical-first. Backed by report.lowStockReport, which this session fixed
 * to run severity/sort over the *entire* matching set before paginating
 * (previously only "most critical within this page" was true) and to make
 * `critical_count` actually count severity === "critical" rows instead of
 * out-of-stock rows.
 */
export default async function LowStockPage({ searchParams }: LowStockPageProps) {
  const params = await searchParams;
  const locationId = params.location_id ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  let data;
  try {
    data = await createServerTrpc().report.lowStockReport.query({
      location_id: locationId || undefined,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      sortBySeverity: "desc",
    });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const items = data.items as LowStockReportItem[];
  const total = data.total;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const isFiltered = Boolean(locationId);

  // Supplementary stat only — sums `shortage` across the *current page*,
  // not the full result set. That's fine here (unlike the ledger's "Net
  // Change," which v1 got wrong by doing the same thing and calling it a
  // total): this is explicitly labeled as page-scoped, not claimed as a
  // tenant-wide total the way Total Alerts and Critical Items are.
  const unitsShortThisPage = items.reduce((sum, item) => sum + Math.max(0, item.shortage), 0);

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center gap-3">
        <DetailBackButton fallbackHref="/stock" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-rose-600/10">
          <AlertTriangle className="h-5 w-5 text-rose-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Low Stock Report</h1>
          <p className="text-sm text-zinc-500">Items at or below their minimum stock level</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">Total Alerts</p>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-white">{total.toLocaleString()}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <TriangleAlert className="h-3.5 w-3.5 text-rose-400" />
            Critical Items
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-rose-400">{data.critical_count.toLocaleString()}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <PackageMinus className="h-3.5 w-3.5 text-amber-400" />
            Units Short (this page)
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-amber-400">{unitsShortThisPage.toLocaleString()}</p>
        </div>
      </div>

      <LowStockReportFilters locationId={locationId} />

      {items.length === 0 ? (
        <LowStockReportEmptyState isFiltered={isFiltered} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min((page - 1) * PAGE_SIZE + items.length, total)} of {total} alerts
          </p>
          <LowStockReportTable items={items} />
          <LowStockReportPagination page={page} totalPages={totalPages} locationId={locationId} />
        </>
      )}
    </div>
  );
}
