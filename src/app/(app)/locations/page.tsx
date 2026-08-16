import { Building2 } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { LocationsFilters } from "@/components/locations/LocationsFilters";
import { LocationsTable, LocationsEmptyState, type Location } from "@/components/locations/LocationsTable";
import { LocationsPagination } from "@/components/locations/LocationsPagination";
import { AddLocationDialog } from "@/components/locations/AddLocationDialog";
import { RecentlyDeletedDialog } from "@/components/locations/RecentlyDeletedDialog";

const PAGE_SIZE = 20;

interface LocationsPageProps {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}

export default async function LocationsPage({ searchParams }: LocationsPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const status = params.status ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  let data;
  try {
    data = await createServerTrpc().location.getAll.query({
      search: search || undefined,
      includeInactive: status === "INACTIVE",
      includeDeleted: status === "DELETED",
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const locations = data.results as Location[];
  const { pagination } = data;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <Building2 className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Locations</h1>
            <p className="text-sm text-zinc-500">Manage your store and warehouse locations</p>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-3">
          <RecentlyDeletedDialog />
          <AddLocationDialog />
        </div>
      </div>

      <LocationsFilters search={search} status={status} />

      {locations.length === 0 ? (
        <LocationsEmptyState search={search || undefined} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of{" "}
            {pagination.total} locations
          </p>
          <LocationsTable locations={locations} />
          <LocationsPagination page={pagination.page} totalPages={pagination.totalPages} search={search} status={status} />
        </>
      )}
    </div>
  );
}
