import { History } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { StockMovementsFilters } from "@/components/stock/StockMovementsFilters";
import { StockMovementsTable, StockMovementsEmptyState } from "@/components/stock/StockMovementsTable";
import { StockMovementsPagination } from "@/components/stock/StockMovementsPagination";
import type { StockMovementEntry } from "@/types/stock";

const PAGE_SIZE = 25;

interface StockMovementsPageProps {
  searchParams: Promise<{
    product_id?: string;
    product_name?: string;
    location_id?: string;
    page?: string;
  }>;
}

/**
 * Global, paginated audit trail of every stock change. Replaces v1's
 * infinite-scroll ledger (client-side-only search box that silently missed
 * anything beyond what had been scrolled in, plus a "Net Change" stat that
 * only reflected loaded rows) with server-driven filtering/pagination and
 * an honest stat: the accurate `total` transaction count from the
 * pagination response, nothing derived from just the current page.
 */
export default async function StockMovementsPage({ searchParams }: StockMovementsPageProps) {
  const params = await searchParams;
  const productId = params.product_id ?? "";
  const productName = params.product_name ?? "";
  const locationId = params.location_id ?? "";
  const page = Math.max(1, Number(params.page) || 1);
  const lockedLocationId = await getSelectedLocationId();
  const effectiveLocationId = lockedLocationId ?? (locationId || undefined);

  const trpc = createServerTrpc();

  let data;
  let lockedLocationName: string | null = null;
  try {
    [data, lockedLocationName] = await Promise.all([
      trpc.stockMovement.getAll.query({
        product_id: productId || undefined,
        location_id: effectiveLocationId,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      }),
      lockedLocationId ? trpc.location.getById.query({ id: lockedLocationId }).then((loc: { name: string }) => loc.name) : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const movements = data.movements as StockMovementEntry[];
  const total = data.total;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const isFiltered = Boolean(productId || locationId);

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <History className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Stock Movements</h1>
            <p className="text-sm text-zinc-500">Audit trail of every adjustment, transfer, and receipt</p>
          </div>
        </div>

        <div className="flex-shrink-0 rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-2.5 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500">Transactions</p>
          <p className="font-mono text-lg font-bold tabular-nums text-white">{total.toLocaleString()}</p>
        </div>
      </div>

      <StockMovementsFilters
        productId={productId}
        productName={productName}
        locationId={locationId}
        lockedLocationName={lockedLocationName}
      />

      {movements.length === 0 ? (
        <StockMovementsEmptyState isFiltered={isFiltered} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min((page - 1) * PAGE_SIZE + movements.length, total)} of{" "}
            {total} movements
          </p>
          <StockMovementsTable movements={movements} />
          <StockMovementsPagination
            page={page}
            totalPages={totalPages}
            productId={productId}
            productName={productName}
            locationId={locationId}
          />
        </>
      )}
    </div>
  );
}
