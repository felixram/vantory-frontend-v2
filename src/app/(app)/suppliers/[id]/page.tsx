import Link from "next/link";
import { Truck, Package, ClipboardList } from "lucide-react";
import { redirect, notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { DetailBackButton } from "@/components/ui/detail-back-button";

interface SupplierDetailPageProps {
  params: Promise<{ id: string }>;
}

const ORDER_METHOD_LABELS: Record<string, string> = {
  EMAIL: "Email",
  PHONE: "Phone",
  WEBSITE: "Website",
  IN_PERSON: "In Person",
  FAX: "Fax",
  OTHER: "Other",
};

function formatMoney(value: number) {
  return `$${value.toFixed(2)}`;
}

export default async function SupplierDetailPage({ params }: SupplierDetailPageProps) {
  const { id } = await params;
  const trpc = createServerTrpc();

  let supplier;
  try {
    supplier = await trpc.supplier.getById.query({ id });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  const performance = await trpc.report.supplierPerformance.query({ supplier_id: id, period: "month" });
  const metrics = performance.suppliers[0];

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <DetailBackButton fallbackHref="/suppliers" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <Truck className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">{supplier.name}</h1>
        </div>
        <span
          className={`ml-auto flex-shrink-0 rounded-lg px-3 py-1 text-xs font-medium ring-1 ring-inset ${
            supplier.supplier_type === "PRIMARY"
              ? "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25"
              : "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60"
          }`}
        >
          {supplier.supplier_type === "PRIMARY" ? "Primary" : "Secondary"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Contact Information</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Contact</dt>
              <dd className="text-right text-zinc-300">{supplier.contact_name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Phone</dt>
              <dd className="text-zinc-300">{supplier.phone || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Email</dt>
              <dd className="truncate text-zinc-300">{supplier.email || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Address</dt>
              <dd className="text-right text-zinc-300">{supplier.address || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Preferred Order Method</dt>
              <dd className="text-zinc-300">
                {supplier.preferred_order_method ? ORDER_METHOD_LABELS[supplier.preferred_order_method] : "—"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Shipping Terms</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Delivery Days</dt>
              <dd className="text-zinc-300">{supplier.delivery_days || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Minimum Order Amount</dt>
              <dd className="font-mono text-zinc-300 tabular-nums">
                {supplier.minimum_order_amount != null ? formatMoney(supplier.minimum_order_amount) : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Free Shipping Minimum</dt>
              <dd className="font-mono text-zinc-300 tabular-nums">
                {supplier.free_shipping_minimum != null ? formatMoney(supplier.free_shipping_minimum) : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Shipping Fee</dt>
              <dd className="font-mono text-zinc-300 tabular-nums">
                {supplier.shipping_fee != null ? formatMoney(supplier.shipping_fee) : "—"}
              </dd>
            </div>
          </dl>
        </div>

        {supplier.notes && (
          <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5 md:col-span-2">
            <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">Notes</h2>
            <p className="whitespace-pre-wrap text-sm text-zinc-300">{supplier.notes}</p>
          </div>
        )}

        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5 md:col-span-2">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Performance — Last 30 Days
          </h2>
          {!metrics ? (
            <p className="py-4 text-sm text-zinc-500">No purchase orders in this period yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Total Orders</p>
                <p className="mt-1 font-mono text-lg text-white tabular-nums">{metrics.total_orders}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Completed</p>
                <p className="mt-1 font-mono text-lg text-emerald-400 tabular-nums">{metrics.completed_orders}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Cancelled</p>
                <p className="mt-1 font-mono text-lg text-red-400 tabular-nums">{metrics.cancelled_orders}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Total Spend</p>
                <p className="mt-1 font-mono text-lg text-white tabular-nums">{formatMoney(metrics.total_value)}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Avg Order Value</p>
                <p className="mt-1 font-mono text-lg text-cyan-300 tabular-nums">
                  {formatMoney(metrics.average_order_value)}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5 md:col-span-2">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Relationships</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link
              href={`/products?supplier=${supplier.id}`}
              className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 transition-colors duration-150 hover:border-zinc-700"
            >
              <Package className="h-5 w-5 flex-shrink-0 text-cyan-400" />
              <div>
                <p className="font-mono text-lg text-white tabular-nums">{supplier.product_count}</p>
                <p className="text-xs text-zinc-500">Products Supplied</p>
              </div>
            </Link>
            <div className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <ClipboardList className="h-5 w-5 flex-shrink-0 text-violet-400" />
              <div>
                <p className="font-mono text-lg text-white tabular-nums">{supplier.purchase_order_count}</p>
                <p className="text-xs text-zinc-500">Purchase Orders</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
