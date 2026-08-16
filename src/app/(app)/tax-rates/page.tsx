import { Percent, ShieldAlert } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { TaxRatesFilters } from "@/components/tax-rates/TaxRatesFilters";
import { TaxRatesTable, TaxRatesEmptyState, type TaxRate } from "@/components/tax-rates/TaxRatesTable";
import { TaxRatesPagination } from "@/components/tax-rates/TaxRatesPagination";
import { AddTaxRateDialog } from "@/components/tax-rates/AddTaxRateDialog";
import { RecentlyDeletedTaxRatesDialog } from "@/components/tax-rates/RecentlyDeletedTaxRatesDialog";

const PAGE_SIZE = 20;
const ELEVATED_ROLES = new Set(["ADMIN", "MANAGER"]);

interface TaxRatesPageProps {
  searchParams: Promise<{ search?: string; type?: string; page?: string }>;
}

/**
 * Tax config is finance-sensitive, same reasoning as Approvals/Stock
 * Movements — gated to ADMIN/MANAGER at the page level (matches
 * count/admin/page.tsx's 403 block) even though the read procedures
 * (getAll/getById) aren't hard-gated server-side; only create/update/
 * delete/restore are (adminMutation).
 */
export default async function TaxRatesPage({ searchParams }: TaxRatesPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const type = params.type ?? "";
  const page = Math.max(1, Number(params.page) || 1);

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

  if (!ELEVATED_ROLES.has(currentUser.role)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <ShieldAlert className="h-10 w-10 text-zinc-700" />
        <p className="text-sm text-zinc-400">You don&apos;t have permission to access this page.</p>
      </div>
    );
  }

  let data;
  try {
    data = await trpc.taxRate.getAll.query({
      search: search || undefined,
      type: type || undefined,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const taxRates = data.results as TaxRate[];
  const { pagination } = data;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <Percent className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Tax Rates</h1>
            <p className="text-sm text-zinc-500">Configure tax rates for products, categories, and locations</p>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <RecentlyDeletedTaxRatesDialog />
          <AddTaxRateDialog />
        </div>
      </div>

      <TaxRatesFilters search={search} type={type} />

      {taxRates.length === 0 ? (
        <TaxRatesEmptyState search={search || undefined} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of{" "}
            {pagination.total} tax rates
          </p>
          <TaxRatesTable taxRates={taxRates} />
          <TaxRatesPagination page={pagination.page} totalPages={pagination.totalPages} search={search} type={type} />
        </>
      )}
    </div>
  );
}
