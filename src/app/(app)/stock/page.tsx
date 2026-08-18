import { Boxes, Package, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { KPICard } from "@/components/dashboard/KPICard";
import { StockFilters, AddStockButton } from "@/components/stock/StockFilters";
import { StockTable, StockEmptyState } from "@/components/stock/StockTable";
import { StockPagination } from "@/components/stock/StockPagination";
import { STOCK_STATUSES, type StockListItem, type StockStatus } from "@/types/stock";

const PAGE_SIZE = 20;

interface StockPageProps {
  searchParams: Promise<{
    search?: string;
    location?: string;
    supplier?: string;
    status?: string;
    archived?: string;
    page?: string;
  }>;
}

export default async function StockPage({ searchParams }: StockPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const location = params.location ?? "";
  const supplier = params.supplier ?? "";
  const status = params.status ?? "";
  const archived = params.archived ?? "";
  const page = Math.max(1, Number(params.page) || 1);
  const isArchived = archived === "true";
  const lockedLocationId = await getSelectedLocationId();
  // A sidebar lock overrides any ?location= param — the point of "locked"
  // is that this page can't be pointed at a different location at all.
  const effectiveLocationId = lockedLocationId ?? (location || undefined);

  const trpc = createServerTrpc();

  let data;
  let lockedLocationName: string | null = null;
  try {
    [data, lockedLocationName] = await Promise.all([
      trpc.stock.getAll.query({
        search: search || undefined,
        location_id: effectiveLocationId,
        supplier_id: supplier || undefined,
        status: STOCK_STATUSES.includes(status as StockStatus) ? (status as StockStatus) : undefined,
        archived: isArchived || undefined,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
        mode: "list",
      }),
      lockedLocationId ? trpc.location.getById.query({ id: lockedLocationId }).then((loc: { name: string }) => loc.name) : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const stocks = data.stocks as StockListItem[];
  const { pagination, statusCounts } = data;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <Boxes className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Stock</h1>
            <p className="text-sm text-zinc-500">Track inventory levels across your locations</p>
          </div>
        </div>

        <AddStockButton />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard index={0} title="Total Items" value={statusCounts.total.toLocaleString()} icon={Package} />
        <KPICard index={1} title="In Stock" value={statusCounts.ok.toLocaleString()} icon={CheckCircle2} />
        <KPICard index={2} title="Low Stock" value={statusCounts.low.toLocaleString()} icon={AlertTriangle} />
        <KPICard index={3} title="Out of Stock" value={statusCounts.outOfStock.toLocaleString()} icon={XCircle} />
      </div>

      <StockFilters
        search={search}
        location={location}
        supplier={supplier}
        status={status}
        archived={archived}
        lockedLocationName={lockedLocationName}
      />

      {stocks.length === 0 ? (
        <StockEmptyState search={search || undefined} archived={isArchived} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of{" "}
            {pagination.total} stock records
          </p>
          <StockTable stocks={stocks} archived={isArchived} />
          <StockPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            search={search}
            location={location}
            supplier={supplier}
            status={status}
            archived={archived}
          />
        </>
      )}
    </div>
  );
}
