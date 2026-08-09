import { Package, Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { ProductFilters } from "@/components/products/ProductFilters";
import { ProductsTable, ProductsEmptyState } from "@/components/products/ProductsTable";
import { ProductsPagination } from "@/components/products/ProductsPagination";

const PAGE_SIZE = 20;

interface ProductsPageProps {
  searchParams: Promise<{ search?: string; category?: string; supplier?: string; page?: string }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const category = params.category ?? "";
  const supplier = params.supplier ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  let data;
  try {
    data = await createServerTrpc().product.getAll.query({
      search: search || undefined,
      category_id: category || undefined,
      supplier_id: supplier || undefined,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/login");
    }
    throw error;
  }

  const { products, pagination } = data;
  const isFiltered = Boolean(search || category || supplier);

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <Package className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Products</h1>
            <p className="text-sm text-zinc-500">Manage your product catalog</p>
          </div>
        </div>

        <button
          disabled
          title="Product creation is coming soon"
          className="flex flex-shrink-0 items-center gap-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-4 py-2.5 text-sm font-medium text-cyan-400 opacity-50 ring-1 ring-inset ring-cyan-500/25"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Add Product</span>
        </button>
      </div>

      <ProductFilters search={search} category={category} supplier={supplier} />

      {products.length === 0 ? (
        <ProductsEmptyState search={search || undefined} isFiltered={isFiltered} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of{" "}
            {pagination.total} products
          </p>
          <ProductsTable products={products} />
          <ProductsPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            search={search}
            category={category}
            supplier={supplier}
          />
        </>
      )}
    </div>
  );
}
