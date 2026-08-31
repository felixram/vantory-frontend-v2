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
import { PurchaseOrderSupplierCard } from "@/components/purchase-orders/PurchaseOrderSupplierCard";
import { PurchaseOrderDestinationCard } from "@/components/purchase-orders/PurchaseOrderDestinationCard";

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
        <PurchaseOrderSupplierCard purchaseOrder={po} />
        <PurchaseOrderDestinationCard purchaseOrder={po} />

        <div className="space-y-3">
          <PurchaseOrderTotalsSummary subtotal={po.subtotal} tax={po.totalTax} total={po.total} currency={po.currency} />
          <SupplierOrderThresholds
            subtotal={po.subtotal}
            minimumOrderAmount={po.supplier?.minimum_order_amount ?? null}
            freeShippingMinimum={po.supplier?.free_shipping_minimum ?? null}
            shippingFee={po.supplier?.shipping_fee ?? null}
            currency={po.currency}
          />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Line Items ({po.items_count})</h2>
        <PurchaseOrderItemsTable
          purchaseOrderId={po.id}
          items={po.purchaseOrderItems}
          currency={po.currency}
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
