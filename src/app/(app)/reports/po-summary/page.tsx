import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { ClipboardList, DollarSign, ShieldAlert } from "lucide-react";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { POSummaryFilters } from "@/components/reports/POSummaryFilters";
import { POSummaryTable, type POSummaryRow } from "@/components/reports/POSummaryTable";
import { formatCurrency } from "@/lib/dashboardHelpers";

interface POSummaryPageProps {
  searchParams: Promise<{ status?: string; supplier?: string; location?: string; currency?: string }>;
}

export default async function POSummaryPage({ searchParams }: POSummaryPageProps) {
  const params = await searchParams;
  const status = params.status ?? "";
  const supplier = params.supplier ?? "";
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

  // purchaseOrderSummary is strictAdminProcedure server-side (ADMIN only) —
  // tenant-wide order value MANAGER shouldn't see.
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
      trpc.report.purchaseOrderSummary.query({
        status: status || undefined,
        supplier_id: supplier || undefined,
        currency: currency || undefined,
        location_id: effectiveLocationId || undefined,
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

  const rows: POSummaryRow[] = data.by_supplier
    .map((s: (typeof data.by_supplier)[number]) => ({
      supplierName: s.supplier_name,
      status: s.status,
      orderCount: s.order_count,
      totalValue: s.total_value,
    }))
    .sort((a: POSummaryRow, b: POSummaryRow) => b.totalValue - a.totalValue);

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center gap-3">
        <DetailBackButton fallbackHref="/reports" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <ClipboardList className="h-5 w-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Purchase Order Summary</h1>
          <p className="text-sm text-zinc-500">Order volume and value by supplier and status</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <ClipboardList className="h-3.5 w-3.5 text-cyan-400" />
            Total Orders
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-white">{data.total_orders.toLocaleString()}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-zinc-500">
            <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
            Total Value
          </div>
          <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-emerald-400">{formatCurrency(data.total_value, data.currency)}</p>
          <p className="mt-1 text-xs text-zinc-500">Shown in {data.currency}</p>
        </div>
      </div>

      <POSummaryFilters
        status={status}
        supplier={supplier}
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

      <POSummaryTable rows={rows} currency={data.currency} />
    </div>
  );
}
