import Link from "next/link";
import { Building2, Boxes } from "lucide-react";
import { redirect, notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { DetailBackButton } from "@/components/ui/detail-back-button";

interface LocationDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function LocationDetailPage({ params }: LocationDetailPageProps) {
  const { id } = await params;
  const trpc = createServerTrpc();

  let location;
  try {
    location = await trpc.location.getById.query({ id });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <DetailBackButton fallbackHref="/locations" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <Building2 className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">{location.name}</h1>
        </div>
        <span
          className={`ml-auto flex-shrink-0 rounded-lg px-3 py-1 text-xs font-medium ring-1 ring-inset ${
            location.active
              ? "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25"
              : "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60"
          }`}
        >
          {location.active ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5 md:col-span-2">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Details</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Address</dt>
              <dd className="text-right text-zinc-300">{location.address}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">City</dt>
              <dd className="text-zinc-300">{location.city || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Postal Code</dt>
              <dd className="text-zinc-300">{location.postalCode || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Default Purchase Tax</dt>
              <dd className="text-zinc-300">
                {location.defaultPurchaseTaxRate
                  ? `${location.defaultPurchaseTaxRate.name} (${location.defaultPurchaseTaxRate.rate}%)`
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Default Sales Tax</dt>
              <dd className="text-zinc-300">
                {location.defaultSalesTaxRate
                  ? `${location.defaultSalesTaxRate.name} (${location.defaultSalesTaxRate.rate}%)`
                  : "—"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5 md:col-span-2">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Relationships</h2>
          <Link
            href="/stock"
            className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 transition-colors duration-150 hover:border-zinc-700"
          >
            <Boxes className="h-5 w-5 flex-shrink-0 text-cyan-400" />
            <div>
              <p className="font-mono text-lg text-white tabular-nums">
                {location.stock_items_count}{" "}
                <span className="text-sm text-zinc-500">({location.total_quantity} units)</span>
              </p>
              <p className="text-xs text-zinc-500">Products stocked here</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
