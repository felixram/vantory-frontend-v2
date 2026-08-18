import { CheckSquare } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { ApprovalsQueueList, ApprovalsQueueEmptyState } from "@/components/purchase-orders/ApprovalsQueueList";
import { PurchaseOrdersPagination } from "@/components/purchase-orders/PurchaseOrdersPagination";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";
import type { PurchaseOrderListItem } from "@/types/purchaseOrder";

const PAGE_SIZE = 20;

interface ApprovalsPageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function ApprovalsPage({ searchParams }: ApprovalsPageProps) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const lockedLocationId = await getSelectedLocationId();

  const trpc = createServerTrpc();

  let data;
  let lockedLocationName: string | null = null;
  try {
    [data, lockedLocationName] = await Promise.all([
      trpc.purchaseOrder.getAll.query({
        status: "PENDING_APPROVAL",
        location_id: lockedLocationId ?? undefined,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
        mode: "list",
      }),
      lockedLocationId
        ? trpc.location.getById.query({ id: lockedLocationId }).then((loc: { name: string }) => loc.name)
        : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const purchaseOrders = data.results as PurchaseOrderListItem[];
  const { pagination } = data;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/10">
            <CheckSquare className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Approvals</h1>
            <p className="text-sm text-zinc-500">Review purchase orders awaiting a decision</p>
          </div>
        </div>
        {lockedLocationName && <LocationLockedBadge locationName={lockedLocationName} />}
      </div>

      {purchaseOrders.length === 0 ? (
        <ApprovalsQueueEmptyState />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            {pagination.total} purchase order{pagination.total === 1 ? "" : "s"} awaiting approval
          </p>
          <ApprovalsQueueList purchaseOrders={purchaseOrders} />
          <PurchaseOrdersPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            search=""
            status=""
            basePath="/approvals"
          />
        </>
      )}
    </div>
  );
}
