"use client";

import { useRouter } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { Combobox } from "@/components/products/Combobox";
import { ProductPicker } from "@/components/purchase-orders/ProductPicker";
import { CreatePurchaseOrderItemsTable } from "@/components/purchase-orders/CreatePurchaseOrderItemsTable";
import { ExistingPurchaseOrderNotice } from "@/components/purchase-orders/ExistingPurchaseOrderNotice";
import { PurchaseOrderTotalsSummary } from "@/components/purchase-orders/PurchaseOrderTotalsSummary";
import { SupplierOrderThresholds } from "@/components/purchase-orders/SupplierOrderThresholds";
import { useSuppliers } from "@/hooks/useSuppliers";
import { useLocations } from "@/hooks/useLocations";
import { useCreatePurchaseOrder } from "@/hooks/useCreatePurchaseOrder";
import { useAuth } from "@/hooks/useAuth";

export default function CreatePurchaseOrderPage() {
  const router = useRouter();
  const { suppliers, isLoading: isLoadingSuppliers } = useSuppliers();
  const { locations, isLoading: isLoadingLocations } = useLocations();
  const {
    supplierId,
    locationId,
    items,
    subtotal,
    existingPo,
    showExistingNotice,
    dismissExistingNotice,
    handleSupplierChange,
    handleLocationChange,
    addItem,
    updateItemQty,
    updateItemUnitPrice,
    removeItem,
    canSubmit,
    isSubmitting,
    handleSubmit,
  } = useCreatePurchaseOrder();
  const selectedSupplier = suppliers.find((s) => s.id === supplierId);
  const { user } = useAuth();
  // Preview currency for this not-yet-created PO: the picked supplier's, else the org default.
  const currency = selectedSupplier?.currency ?? user?.default_currency ?? "USD";

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <DetailBackButton fallbackHref="/purchase-orders" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <ClipboardList className="h-5 w-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Create Purchase Order</h1>
          <p className="text-sm text-zinc-500">Pick a supplier and destination, then add line items</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-300">
            Supplier
            <span className="ml-0.5 text-rose-400">*</span>
          </label>
          <Combobox
            value={supplierId}
            options={suppliers}
            onChange={handleSupplierChange}
            placeholder="Select a supplier..."
            isLoading={isLoadingSuppliers}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-300">
            Destination Location
            <span className="ml-0.5 text-rose-400">*</span>
          </label>
          <Combobox
            value={locationId}
            options={locations}
            onChange={handleLocationChange}
            placeholder="Select a location..."
            isLoading={isLoadingLocations}
          />
        </div>
      </div>

      {showExistingNotice && existingPo && (
        <ExistingPurchaseOrderNotice po={existingPo} onDismiss={dismissExistingNotice} />
      )}

      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Items</h2>
        <ProductPicker
          onAdd={addItem}
          excludeProductIds={items.map((i) => i.product_id)}
          disabled={!supplierId || !locationId}
          supplierId={supplierId}
          locationId={locationId}
        />
        {(!supplierId || !locationId) && (
          <p className="text-xs text-zinc-500">Select a supplier and location before adding items.</p>
        )}
        <CreatePurchaseOrderItemsTable
          items={items}
          onChangeQty={updateItemQty}
          onChangeUnitPrice={updateItemUnitPrice}
          onRemove={removeItem}
          currency={currency}
          disabled={isSubmitting}
        />
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        {selectedSupplier && (
          <SupplierOrderThresholds
            subtotal={subtotal}
            minimumOrderAmount={selectedSupplier.minimum_order_amount}
            freeShippingMinimum={selectedSupplier.free_shipping_minimum}
            shippingFee={selectedSupplier.shipping_fee}
            currency={currency}
          />
        )}
        <div className="w-full max-w-xs md:ml-auto">
          <PurchaseOrderTotalsSummary subtotal={subtotal} total={subtotal} currency={currency} />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-zinc-800 pt-6">
        <button
          type="button"
          onClick={() => router.back()}
          disabled={isSubmitting}
          className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Creating...
            </>
          ) : (
            "Create Purchase Order"
          )}
        </button>
      </div>
    </div>
  );
}
