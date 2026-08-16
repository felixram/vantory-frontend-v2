import { ClipboardList } from "lucide-react";
import { redirect, notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { PurchaseOrderStatusBadge } from "@/components/purchase-orders/PurchaseOrderStatusBadge";
import { PurchaseOrderTotalsSummary } from "@/components/purchase-orders/PurchaseOrderTotalsSummary";
import { SupplierOrderThresholds } from "@/components/purchase-orders/SupplierOrderThresholds";
import { PurchaseOrderActions } from "@/components/purchase-orders/PurchaseOrderActions";
import { PurchaseOrderItemsTable } from "@/components/purchase-orders/PurchaseOrderItemsTable";
import { PurchaseOrderAuditLog } from "@/components/purchase-orders/PurchaseOrderAuditLog";

interface PurchaseOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PurchaseOrderDetailPage({ params }: PurchaseOrderDetailPageProps) {
  const { id } = await params;
  const trpc = createServerTrpc();

  let po;
  try {
    po = await trpc.purchaseOrder.getById.query({ id });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  const canEditItems = po.allowedActions.includes("edit_items");

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center gap-3">
        <DetailBackButton fallbackHref="/purchase-orders" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <ClipboardList className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">{po.po_number}</h1>
          <p className="text-sm text-zinc-500">
            Created {new Date(po.createdAt).toLocaleDateString()}
            {po.is_unlocked && <span className="ml-2 text-amber-400">Unlocked for editing</span>}
          </p>
        </div>
        <PurchaseOrderStatusBadge status={po.status} className="ml-auto flex-shrink-0" />
      </div>

      <PurchaseOrderActions purchaseOrder={po} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Supplier</h2>
          {po.supplier ? (
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Name</dt>
                <dd className="text-right text-zinc-300">{po.supplier.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Contact</dt>
                <dd className="text-right text-zinc-300">{po.supplier.contact_name || "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Phone</dt>
                <dd className="text-zinc-300">{po.supplier.phone || "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Email</dt>
                <dd className="truncate text-zinc-300">{po.supplier.email || "—"}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-zinc-500">No supplier assigned</p>
          )}
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Destination</h2>
          {po.destinationLocation ? (
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Location</dt>
                <dd className="text-right text-zinc-300">{po.destinationLocation.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Address</dt>
                <dd className="text-right text-zinc-300">{po.destinationLocation.address}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">City</dt>
                <dd className="text-zinc-300">{po.destinationLocation.city || "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Postal Code</dt>
                <dd className="text-zinc-300">{po.destinationLocation.postalCode || "—"}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-zinc-500">No destination location set</p>
          )}
        </div>

        <div className="space-y-3">
          <PurchaseOrderTotalsSummary subtotal={po.subtotal} tax={po.totalTax} total={po.total} />
          <SupplierOrderThresholds
            subtotal={po.subtotal}
            minimumOrderAmount={po.supplier?.minimum_order_amount ?? null}
            freeShippingMinimum={po.supplier?.free_shipping_minimum ?? null}
            shippingFee={po.supplier?.shipping_fee ?? null}
          />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Line Items ({po.items_count})</h2>
        <PurchaseOrderItemsTable
          purchaseOrderId={po.id}
          items={po.purchaseOrderItems}
          canEdit={canEditItems}
          supplierId={po.supplier_id}
          locationId={po.destination_location_id}
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Audit Log</h2>
        <PurchaseOrderAuditLog logs={po.auditLogs} />
      </div>
    </div>
  );
}
