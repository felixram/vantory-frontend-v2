import { Truck } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { SuppliersFilters } from "@/components/suppliers/SuppliersFilters";
import { SuppliersTable, SuppliersEmptyState, type Supplier } from "@/components/suppliers/SuppliersTable";
import { SuppliersPagination } from "@/components/suppliers/SuppliersPagination";
import { AddSupplierDialog } from "@/components/suppliers/AddSupplierDialog";
import { RecentlyDeletedDialog } from "@/components/suppliers/RecentlyDeletedDialog";

const PAGE_SIZE = 20;

interface SuppliersPageProps {
  searchParams: Promise<{ search?: string; type?: string; page?: string }>;
}

export default async function SuppliersPage({ searchParams }: SuppliersPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const type = params.type ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  let data;
  try {
    data = await createServerTrpc().supplier.getAll.query({
      search: search || undefined,
      supplier_type: type === "PRIMARY" || type === "SECONDARY" ? type : undefined,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const suppliers = data.results as Supplier[];
  const { pagination } = data;
  const isFiltered = Boolean(search || type);

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <Truck className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Suppliers</h1>
            <p className="text-sm text-zinc-500">Manage your supplier relationships</p>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <RecentlyDeletedDialog />
          <AddSupplierDialog />
        </div>
      </div>

      <SuppliersFilters search={search} type={type} />

      {suppliers.length === 0 ? (
        <SuppliersEmptyState search={search || undefined} isFiltered={isFiltered} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of{" "}
            {pagination.total} suppliers
          </p>
          <SuppliersTable suppliers={suppliers} />
          <SuppliersPagination page={pagination.page} totalPages={pagination.totalPages} search={search} type={type} />
        </>
      )}
    </div>
  );
}
