import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { PurchaseOrdersFilters } from "@/components/purchase-orders/PurchaseOrdersFilters";
import { PurchaseOrdersTable, PurchaseOrdersEmptyState } from "@/components/purchase-orders/PurchaseOrdersTable";
import { PurchaseOrdersPagination } from "@/components/purchase-orders/PurchaseOrdersPagination";
import type { PurchaseOrderListItem, PurchaseOrderStatus } from "@/types/purchaseOrder";

const PAGE_SIZE = 20;

interface PurchaseOrdersPageProps {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}

export default async function PurchaseOrdersPage({ searchParams }: PurchaseOrdersPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const status = params.status ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  let data;
  try {
    data = await createServerTrpc().purchaseOrder.getAll.query({
      search: search || undefined,
      status: (status || undefined) as PurchaseOrderStatus | undefined,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      mode: "list",
    });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/login");
    }
    throw error;
  }

  const purchaseOrders = data.results as PurchaseOrderListItem[];
  const { pagination } = data;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <ClipboardList className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Purchase Orders</h1>
            <p className="text-sm text-zinc-500">Manage orders placed with your suppliers</p>
          </div>
        </div>

        <Link
          href="/purchase-orders/new"
          className="flex flex-shrink-0 items-center gap-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-4 py-2.5 text-sm font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors duration-150 hover:from-cyan-500/30 hover:to-cyan-600/20"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New Purchase Order</span>
        </Link>
      </div>

      <PurchaseOrdersFilters search={search} status={status} />

      {purchaseOrders.length === 0 ? (
        <PurchaseOrdersEmptyState search={search || undefined} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of{" "}
            {pagination.total} purchase orders
          </p>
          <PurchaseOrdersTable purchaseOrders={purchaseOrders} />
          <PurchaseOrdersPagination page={pagination.page} totalPages={pagination.totalPages} search={search} status={status} />
        </>
      )}
    </div>
  );
}
