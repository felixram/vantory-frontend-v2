"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ShoppingCart,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Building2,
  Package,
  ExternalLink,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import type { RouterOutputs } from "@/lib/trpc";

type SuggestedPOsData = RouterOutputs["inventoryCount"]["getSuggestedPOs"];
type SuggestedSupplierGroup = SuggestedPOsData["suggestedPOs"][number];
type SuggestedItem = SuggestedSupplierGroup["items"][number];
type SkippedItem = SuggestedPOsData["skipped"][number];
type AlreadyOrderedEntry = SuggestedPOsData["alreadyOrdered"][number];

interface EditableItem extends SuggestedItem {
  included: boolean;
}

interface EditableSupplierGroup {
  supplier_id: string;
  supplier_name: string;
  items: EditableItem[];
}

interface SuggestedPOsClientProps {
  sessionId: string;
  locationId: string;
  initialSuggestedPOs: SuggestedSupplierGroup[];
  initialSkipped: SkippedItem[];
  initialAlreadyOrdered: AlreadyOrderedEntry[];
}

function calculateGroupSubtotal(items: EditableItem[]): number {
  return items
    .filter((i) => i.included && i.order_qty > 0)
    .reduce((sum, i) => sum + i.order_qty * i.unit_price, 0);
}

/**
 * Interactive part of the post-approval suggested-POs screen: editable
 * qty/unit-price per line grouped by supplier, a skipped-items section
 * (no supplier / no par level), and the submit-all-orders flow. Ported
 * from v1's SuggestedPOsPage, but data arrives as props from the server
 * component above instead of a client-side useQuery (no loading/error
 * states to render here — the page already resolved those).
 */
export function SuggestedPOsClient({
  sessionId,
  locationId,
  initialSuggestedPOs,
  initialSkipped,
  initialAlreadyOrdered,
}: SuggestedPOsClientProps) {
  const [showSkipped, setShowSkipped] = useState(false);
  const [showAlreadyOrdered, setShowAlreadyOrdered] = useState(false);
  const [groups, setGroups] = useState<EditableSupplierGroup[]>(() =>
    initialSuggestedPOs.map((g) => ({
      ...g,
      items: g.items.map((item) => ({ ...item, included: true })),
    }))
  );
  const [createdOrders, setCreatedOrders] = useState<
    { purchaseOrderId: string; poNumber: string; supplierId: string }[] | null
  >(null);
  const [skippedSupplierNames, setSkippedSupplierNames] = useState<string[]>([]);

  const utils = trpc.useUtils();
  const createMutation = trpc.inventoryCount.createSuggestedPOs.useMutation({
    onSuccess: (result) => {
      utils.purchaseOrder.getAll.invalidate();
      toast.success(result.message);
      setCreatedOrders(result.orders);
      // Map skipped supplier ids back to names using the groups that were
      // actually submitted — those already had the name attached.
      const nameById = new Map(groups.map((g) => [g.supplier_id, g.supplier_name]));
      setSkippedSupplierNames(
        result.skippedSupplierIds.map((id) => nameById.get(id) ?? "Unknown supplier"),
      );
    },
    onError: (err) => toast.error(err.message || "Failed to create purchase orders"),
  });

  function updateItem(
    supplierIdx: number,
    itemIdx: number,
    field: "order_qty" | "unit_price" | "included",
    value: number | boolean
  ) {
    setGroups((prev) =>
      prev.map((g, si) => {
        if (si !== supplierIdx) return g;
        return {
          ...g,
          items: g.items.map((item, ii) => (ii !== itemIdx ? item : { ...item, [field]: value })),
        };
      })
    );
  }

  const includedGroups = groups
    .map((g) => ({ ...g, items: g.items.filter((item) => item.included && item.order_qty > 0) }))
    .filter((g) => g.items.length > 0);

  const totalOrders = includedGroups.length;
  const totalItems = includedGroups.reduce((sum, g) => sum + g.items.length, 0);

  function handleCreate() {
    if (totalOrders === 0) return;
    createMutation.mutate({
      session_id: sessionId,
      location_id: locationId,
      orders: includedGroups.map((g) => ({
        supplier_id: g.supplier_id,
        items: g.items.map((item) => ({
          product_id: item.product_id,
          qty: item.order_qty,
          unit_price: item.unit_price,
          unit: item.unit ?? undefined,
        })),
      })),
    });
  }

  if (createdOrders) {
    const allSkipped = createdOrders.length === 0 && skippedSupplierNames.length > 0;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-950 px-6 text-center">
        <CheckCircle2 className="h-12 w-12 text-emerald-400" />
        <div>
          <h1 className="text-xl font-bold text-white">
            {allSkipped
              ? "Already Created"
              : `${createdOrders.length} Purchase Order${createdOrders.length !== 1 ? "s" : ""} Created`}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            {allSkipped
              ? "Every supplier in this batch already had an order from this count — nothing new was created."
              : "Review them below or head back to the dashboard."}
          </p>
          {skippedSupplierNames.length > 0 && !allSkipped && (
            <p className="mt-1 text-xs text-zinc-600">
              Skipped (already ordered): {skippedSupplierNames.join(", ")}
            </p>
          )}
        </div>
        <div className="w-full max-w-sm space-y-2">
          {createdOrders.map((order) => (
            <Link
              key={order.purchaseOrderId}
              href={`/purchase-orders/${order.purchaseOrderId}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/60 bg-zinc-900/50 px-4 py-3 text-left transition-colors duration-150 hover:border-cyan-500/30 hover:bg-zinc-800/40"
            >
              <span className="text-sm font-medium text-white">{order.poNumber}</span>
              <ExternalLink className="h-4 w-4 flex-shrink-0 text-zinc-500" />
            </Link>
          ))}
        </div>
        <div className="flex gap-3">
          <Link
            href="/purchase-orders"
            className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
          >
            View All Purchase Orders
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 hover:opacity-90"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b border-zinc-800/50 bg-zinc-950/95 px-4 py-4 backdrop-blur-sm sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          <DetailBackButton fallbackHref="/count/review" />
          <div>
            <h1 className="text-lg font-bold text-white">Suggested Purchase Orders</h1>
            <p className="text-xs text-zinc-500">
              {totalItems} item{totalItems !== 1 ? "s" : ""} across {totalOrders} order{totalOrders !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        {/* Summary banner */}
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex items-start gap-3">
            <ShoppingCart className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-400" />
            <div>
              <p className="text-sm font-medium text-amber-300">Items below minimum stock levels detected</p>
              <p className="mt-1 text-xs text-zinc-400">
                Review the suggested quantities below. Projections account for expected usage between count day and
                delivery. You can adjust quantities, prices, or exclude items before creating orders.
              </p>
            </div>
          </div>
        </div>

        {/* Supplier groups */}
        {groups.map((group, groupIdx) => {
          const groupTotal = calculateGroupSubtotal(group.items);
          const includedCount = group.items.filter((i) => i.included).length;

          return (
            <div key={group.supplier_id} className="overflow-hidden rounded-xl border border-zinc-800/50 bg-zinc-900/50">
              {/* Supplier header */}
              <div className="flex items-center justify-between border-b border-zinc-800/50 bg-zinc-800/30 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 text-violet-400" />
                  <span className="text-sm font-medium text-white">{group.supplier_name}</span>
                  <span className="text-xs text-zinc-500">
                    {includedCount} item{includedCount !== 1 ? "s" : ""}
                  </span>
                </div>
                <span className="font-mono text-sm text-zinc-400">${groupTotal.toFixed(2)}</span>
              </div>

              {/* Items */}
              <div className="divide-y divide-zinc-800/30">
                {/* Desktop header row */}
                <div className="hidden grid-cols-[32px_1fr_80px_80px_80px_90px] gap-3 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-600 sm:grid">
                  <div />
                  <div>Product</div>
                  <div className="text-center">Projected</div>
                  <div className="text-center">Par</div>
                  <div className="text-center">Order Qty</div>
                  <div className="text-right">Unit Price</div>
                </div>

                {group.items.map((item, itemIdx) => (
                  <div
                    key={item.product_id}
                    className={cn(
                      "flex flex-col gap-2 px-4 py-3 sm:grid sm:grid-cols-[32px_1fr_80px_80px_80px_90px] sm:items-center sm:gap-3",
                      !item.included && "opacity-40"
                    )}
                  >
                    {/* Checkbox (desktop) */}
                    <div className="hidden items-center sm:flex">
                      <input
                        type="checkbox"
                        checked={item.included}
                        onChange={(e) => updateItem(groupIdx, itemIdx, "included", e.target.checked)}
                        className="h-4 w-4 rounded border-zinc-600 bg-zinc-800 accent-cyan-500"
                      />
                    </div>

                    {/* Product info */}
                    <div className="flex w-full items-center gap-2 sm:w-auto">
                      <div className="sm:hidden">
                        <input
                          type="checkbox"
                          checked={item.included}
                          onChange={(e) => updateItem(groupIdx, itemIdx, "included", e.target.checked)}
                          className="h-4 w-4 rounded border-zinc-600 bg-zinc-800 accent-cyan-500"
                        />
                      </div>
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <Package className="h-4 w-4 flex-shrink-0 text-zinc-500" />
                        <div className="min-w-0">
                          <p className="truncate text-sm text-white">{item.product_name}</p>
                          {item.sku && <p className="font-mono text-[10px] text-zinc-600">{item.sku}</p>}
                        </div>
                      </div>
                    </div>

                    {/* Mobile: inline stats */}
                    <div className="mt-1 flex w-full items-center justify-between gap-2 sm:contents sm:mt-0">
                      {/* Projected qty */}
                      <div className="text-center">
                        <span className="block text-[10px] text-zinc-600 sm:hidden">Projected</span>
                        <span className="font-mono text-sm text-zinc-500">
                          {item.projected_qty.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </span>
                        {item.expected_usage > 0 && (
                          <span className="block text-[10px] text-zinc-600">
                            (counted: {item.current_qty.toLocaleString(undefined, { maximumFractionDigits: 2 })}, usage:{" "}
                            {item.expected_usage.toLocaleString(undefined, { maximumFractionDigits: 2 })})
                          </span>
                        )}
                      </div>

                      {/* Par level */}
                      <div className="text-center">
                        <span className="block text-[10px] text-zinc-600 sm:hidden">Par</span>
                        <span className="font-mono text-sm text-zinc-400">
                          {item.par_level.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </span>
                      </div>

                      {/* Order qty (editable) */}
                      <div className="text-center">
                        <span className="block text-[10px] text-zinc-600 sm:hidden">Order</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.01"
                          value={item.order_qty}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!Number.isNaN(val) && val >= 0) updateItem(groupIdx, itemIdx, "order_qty", val);
                          }}
                          className="mx-auto h-8 w-16 rounded-lg border border-zinc-700 bg-zinc-800/50 px-2 text-center font-mono text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
                        />
                        {item.unit && <span className="ml-1 hidden text-[10px] text-zinc-600 sm:inline">{item.unit}</span>}
                      </div>

                      {/* Unit price (editable) */}
                      <div className="text-right">
                        <span className="block text-[10px] text-zinc-600 sm:hidden">Price</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!Number.isNaN(val) && val >= 0) updateItem(groupIdx, itemIdx, "unit_price", val);
                          }}
                          className="ml-auto h-8 w-20 rounded-lg border border-zinc-700 bg-zinc-800/50 px-2 text-right font-mono text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Already ordered — suppliers that already got a PO from this count */}
        {initialAlreadyOrdered.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-zinc-800/50 bg-zinc-900/30">
            <button
              type="button"
              onClick={() => setShowAlreadyOrdered((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-sm text-zinc-500 transition-colors hover:text-zinc-400"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>
                  {initialAlreadyOrdered.length} supplier{initialAlreadyOrdered.length !== 1 ? "s" : ""} already
                  ordered
                </span>
              </div>
              {showAlreadyOrdered ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
            {showAlreadyOrdered && (
              <div className="space-y-1.5 border-t border-zinc-800/30 px-4 py-2">
                {initialAlreadyOrdered.map((entry) => (
                  <Link
                    key={entry.supplier_id}
                    href={`/purchase-orders/${entry.purchaseOrderId}`}
                    className="flex items-center justify-between gap-2 py-1 text-xs text-zinc-500 transition-colors hover:text-cyan-400"
                  >
                    <span>{entry.supplier_name}</span>
                    <span className="flex items-center gap-1 text-zinc-600">
                      {entry.poNumber}
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Skipped items */}
        {initialSkipped.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-zinc-800/50 bg-zinc-900/30">
            <button
              type="button"
              onClick={() => setShowSkipped((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-sm text-zinc-500 transition-colors hover:text-zinc-400"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-zinc-600" />
                <span>
                  {initialSkipped.length} item{initialSkipped.length !== 1 ? "s" : ""} skipped
                </span>
              </div>
              {showSkipped ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
            {showSkipped && (
              <div className="space-y-1.5 border-t border-zinc-800/30 px-4 py-2">
                {initialSkipped.map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-1 text-xs text-zinc-500">
                    <span>{item.product_name}</span>
                    <span className="text-zinc-600">
                      {item.reason === "no_supplier" ? "No supplier assigned" : "No par level set"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sticky footer */}
      <div className="sticky bottom-0 border-t border-zinc-800/50 bg-zinc-950/95 px-4 py-4 backdrop-blur-sm sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <Link href="/dashboard" className="text-sm text-zinc-500 transition-colors hover:text-zinc-300">
            Skip
          </Link>
          <button
            type="button"
            onClick={handleCreate}
            disabled={totalOrders === 0 || createMutation.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createMutation.isPending ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Creating...
              </>
            ) : (
              <>
                <ShoppingCart className="h-4 w-4" />
                Create {totalOrders} Order{totalOrders !== 1 ? "s" : ""}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
