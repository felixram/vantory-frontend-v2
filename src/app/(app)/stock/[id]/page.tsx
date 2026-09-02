import { Boxes } from "lucide-react";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { CopyableText } from "@/components/ui/copyable-text";
import { StockStatusBadge } from "@/components/stock/StockStatusBadge";
import { StockQuickActions } from "@/components/stock/StockQuickActions";
import { StockMovementsPanel } from "@/components/stock/StockMovementsPanel";
import { findBaseUnit } from "@/lib/unitConversion";

interface StockDetailPageProps {
  params: Promise<{ id: string }>;
}

function formatQty(value: number | null, unitName: string | null | undefined) {
  if (value === null) return "—";
  return unitName ? `${value} ${unitName}` : String(value);
}

export default async function StockDetailPage({ params }: StockDetailPageProps) {
  const { id } = await params;
  const trpc = createServerTrpc();

  let stock;
  try {
    stock = await trpc.stock.getById.query({ id });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  const conversions = stock.product?.unitConversions ?? [];
  const baseUnitName = findBaseUnit(conversions)?.unit_name ?? null;
  const isArchived = !!stock.deletedAt;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center gap-3">
        <DetailBackButton fallbackHref="/stock" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <Boxes className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {stock.product?.name ?? "Unknown Product"}
          </h1>
          {stock.product?.sku ? (
            <CopyableText value={stock.product.sku} label="SKU" className="font-mono text-sm text-zinc-500" />
          ) : (
            <p className="font-mono text-sm text-zinc-500">No SKU</p>
          )}
        </div>
        <div className="ml-auto flex flex-shrink-0 flex-wrap items-center gap-2">
          {isArchived && (
            <span className="rounded-lg bg-zinc-800/60 px-2.5 py-0.5 text-xs font-medium text-zinc-400 ring-1 ring-inset ring-zinc-700/60">
              Archived
            </span>
          )}
          <StockStatusBadge status={stock.status} />
        </div>
      </div>

      {stock.location && (
        <p className="-mt-4 text-sm text-zinc-500">
          Location:{" "}
          <Link href={`/locations/${stock.location.id}`} className="text-cyan-400 hover:underline">
            {stock.location.name}
          </Link>
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Current Qty</p>
          <p className="mt-2 font-mono text-2xl tabular-nums text-white">{formatQty(stock.qty, baseUnitName)}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Minimum Level</p>
          <p className="mt-2 font-mono text-2xl tabular-nums text-white">
            {formatQty(stock.minimumStockLevel, baseUnitName)}
          </p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Par Level</p>
          <p className="mt-2 font-mono text-2xl tabular-nums text-white">{formatQty(stock.parLevel, baseUnitName)}</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Expected Usage</p>
          <p className="mt-2 font-mono text-2xl tabular-nums text-white">
            {formatQty(stock.expectedUsage, baseUnitName)}
          </p>
        </div>
      </div>

      <StockQuickActions
        stock={{
          id: stock.id,
          productId: stock.productId ?? "",
          productName: stock.product?.name ?? "Unknown Product",
          qty: stock.qty,
          location_id: stock.location_id ?? "",
          locationName: stock.location?.name ?? null,
          baseUnitName,
          minimumStockLevel: stock.minimumStockLevel,
          parLevel: stock.parLevel,
          expectedUsage: stock.expectedUsage,
          isArchived,
        }}
      />

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Recent Movements</h2>
        <StockMovementsPanel productId={stock.productId} locationId={stock.location_id} />
      </div>
    </div>
  );
}
