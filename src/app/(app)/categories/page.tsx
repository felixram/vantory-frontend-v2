import { FolderTree } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { CategoriesFilters } from "@/components/categories/CategoriesFilters";
import { CategoriesTable, CategoriesEmptyState, type Category } from "@/components/categories/CategoriesTable";
import { CategoriesPagination } from "@/components/categories/CategoriesPagination";
import { AddCategoryDialog } from "@/components/categories/AddCategoryDialog";
import { RecentlyDeletedDialog } from "@/components/categories/RecentlyDeletedDialog";

const PAGE_SIZE = 20;

interface CategoriesPageProps {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export default async function CategoriesPage({ searchParams }: CategoriesPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  let data;
  try {
    data = await createServerTrpc().category.getAll.query({
      search: search || undefined,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const categories = data.results as Category[];
  const { pagination } = data;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <FolderTree className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Categories</h1>
            <p className="text-sm text-zinc-500">Organize your product catalog</p>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <RecentlyDeletedDialog />
          <AddCategoryDialog />
        </div>
      </div>

      <CategoriesFilters search={search} />

      {categories.length === 0 ? (
        <CategoriesEmptyState search={search || undefined} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of{" "}
            {pagination.total} categories
          </p>
          <CategoriesTable categories={categories} />
          <CategoriesPagination page={pagination.page} totalPages={pagination.totalPages} search={search} />
        </>
      )}
    </div>
  );
}
