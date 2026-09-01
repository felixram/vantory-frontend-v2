import { Receipt, Settings, X } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { InvoicesFilters } from "@/components/invoices/InvoicesFilters";
import { InvoicesTable, InvoicesEmptyState, type InvoiceListItem } from "@/components/invoices/InvoicesTable";
import { InvoicesSupplierFolders } from "@/components/invoices/InvoicesSupplierFolders";
import { InvoicesPagination } from "@/components/invoices/InvoicesPagination";
import { InvoiceUploadButton } from "@/components/invoices/InvoiceUploadButton";

const PAGE_SIZE = 20;

interface InvoicesPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    location?: string;
    page?: string;
    view?: string;
    supplier?: string;
    unmatched?: string;
  }>;
}

export default async function InvoicesPage({ searchParams }: InvoicesPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const status = params.status ?? "";
  const location = params.location ?? "";
  const page = Math.max(1, Number(params.page) || 1);
  const view = params.view === "folders" ? "folders" : "list";
  const supplierId = params.supplier ?? "";
  const unmatchedOnly = params.unmatched === "1";

  const lockedLocationId = await getSelectedLocationId();
  const effectiveLocationId = lockedLocationId ?? (location || undefined);

  const trpc = createServerTrpc();

  let stats;
  let currentUser;
  let lockedLocationName: string | null = null;
  let listData: Awaited<ReturnType<typeof trpc.invoice.getAll.query>> | null = null;
  let folderData: Awaited<ReturnType<typeof trpc.invoice.getSupplierGroups.query>> | null = null;

  try {
    [stats, currentUser, lockedLocationName] = await Promise.all([
      trpc.invoice.getStats.query({ locationId: effectiveLocationId }),
      trpc.auth.current.query(),
      lockedLocationId
        ? trpc.location.getById.query({ id: lockedLocationId }).then((loc: { name: string }) => loc.name)
        : Promise.resolve(null),
    ]);

    if (view === "folders") {
      folderData = await trpc.invoice.getSupplierGroups.query({
        search: search || undefined,
        status: status || undefined,
        locationId: effectiveLocationId,
      });
    } else {
      listData = await trpc.invoice.getAll.query({
        search: search || undefined,
        status: status || undefined,
        locationId: effectiveLocationId,
        supplierId: !unmatchedOnly && supplierId ? supplierId : undefined,
        unmatched: unmatchedOnly ? true : undefined,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      });
    }
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const isElevated = currentUser.role === "ADMIN" || currentUser.role === "MANAGER";

  const invoices = (listData?.results ?? []) as InvoiceListItem[];
  const pagination = listData?.pagination;
  const supplierScopeName = unmatchedOnly
    ? "Unmatched / Unknown sender"
    : supplierId
      ? invoices[0]?.supplier_name || "this supplier"
      : null;
  const clearScopeHref = (() => {
    const p = new URLSearchParams();
    if (search) p.set("search", search);
    if (status) p.set("status", status);
    if (location) p.set("location", location);
    const qs = p.toString();
    return qs ? `/invoices?${qs}` : "/invoices";
  })();

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-600/10">
            <Receipt className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Invoices</h1>
            <p className="text-sm text-zinc-500">Review and manage received invoices</p>
          </div>
        </div>

        {isElevated && (
          <div className="flex items-center gap-2">
            <InvoiceUploadButton />
            <Link
              href="/invoices/settings"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-500 transition-colors hover:border-indigo-500/30 hover:bg-indigo-950/30 hover:text-indigo-400"
              title="Invoice settings"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      <InvoicesFilters
        search={search}
        status={status}
        location={location}
        view={view}
        stats={stats}
        lockedLocationName={lockedLocationName}
      />

      {view === "folders" && folderData ? (
        <InvoicesSupplierFolders
          groups={folderData.groups}
          unmatched={folderData.unmatched}
          status={status}
          search={search}
          locationId={effectiveLocationId ?? ""}
        />
      ) : (
        <>
          {supplierScopeName && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-3.5 py-2.5">
              <span className="text-xs text-indigo-200">
                Showing invoices from <span className="font-semibold">{supplierScopeName}</span>
              </span>
              <Link
                href={clearScopeHref}
                className="flex items-center gap-1 text-xs font-medium text-indigo-400 transition-colors hover:text-indigo-300"
              >
                <X className="h-3 w-3" />
                Clear
              </Link>
            </div>
          )}

          {invoices.length === 0 || !pagination ? (
            <InvoicesEmptyState hasLocationFilter={!!location} />
          ) : (
            <>
              <p className="text-xs text-zinc-500">
                Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of {pagination.total} invoices
              </p>
              <div className="overflow-hidden rounded-2xl border border-indigo-900/30 bg-zinc-900/80">
                <InvoicesTable invoices={invoices} />
              </div>
              <InvoicesPagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                search={search}
                status={status}
                location={location}
                supplier={unmatchedOnly ? "" : supplierId}
                unmatched={unmatchedOnly}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
