"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { ReasonDialog } from "@/components/ui/reason-dialog";
import { ProductPicker, type ProductPickerItem } from "./ProductPicker";
import type { PurchaseOrderItem } from "@/types/purchaseOrder";
import { formatMoney } from "@/lib/formatMoney";

interface PurchaseOrderItemsTableProps {
  purchaseOrderId: string;
  items: PurchaseOrderItem[];
  /** ISO 4217 code this PO is placed in (null = tenant default / USD). */
  currency: string | null;
  /** `allowedActions.includes("edit_items")` — gates edit/remove/add affordances. Viewing is always allowed. */
  canEdit: boolean;
  /** The PO's supplier — scopes the "Add Item" picker to that supplier's catalog. */
  supplierId: string | null;
  /** The PO's destination location — used by the picker for stock context only. */
  locationId: string | null;
}

interface DraftEdit {
  qty: string;
  unit: string;
  unit_price: string;
}

type PendingAction =
  | { type: "update"; itemId: string; productName: string; draft: DraftEdit }
  | { type: "remove"; itemId: string; productName: string }
  | { type: "add"; item: ProductPickerItem };

/**
 * View + edit table for PO line items. Every mutation (add/update/remove)
 * goes through ReasonDialog first — updateItem/removeItem require a reason
 * server-side (min 3 chars), and addItem accepts one optionally; we prompt
 * for all three consistently since every change here writes (or is eligible
 * to write) a PurchaseOrderAudit row.
 */
export function PurchaseOrderItemsTable({ purchaseOrderId, items, currency, canEdit, supplierId, locationId }: PurchaseOrderItemsTableProps) {
  const router = useRouter();
  const formatCurrency = (value: number) => formatMoney(value, currency);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftEdit>({ qty: "", unit: "", unit_price: "" });
  const [pending, setPending] = useState<PendingAction | null>(null);

  const addMutation = trpc.purchaseOrder.addItem.useMutation({
    onSuccess: () => {
      toast.success("Item added");
      router.refresh();
    },
    onError: (error) => toast.error(error.message || "Failed to add item"),
  });
  const updateMutation = trpc.purchaseOrder.updateItem.useMutation({
    onSuccess: () => {
      toast.success("Item updated");
      router.refresh();
    },
    onError: (error) => toast.error(error.message || "Failed to update item"),
  });
  const removeMutation = trpc.purchaseOrder.removeItem.useMutation({
    onSuccess: () => {
      toast.success("Item removed");
      router.refresh();
    },
    onError: (error) => toast.error(error.message || "Failed to remove item"),
  });

  const isMutating = addMutation.isPending || updateMutation.isPending || removeMutation.isPending;
  const showReceivedColumn = items.some((item) => item.received_qty != null);

  function startEdit(item: PurchaseOrderItem) {
    setEditingId(item.id);
    setDraft({
      qty: String(item.qty),
      unit: item.unit ?? "",
      unit_price: String(item.unit_price ?? 0),
    });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  function requestSave(item: PurchaseOrderItem) {
    setPending({ type: "update", itemId: item.id, productName: item.product?.name ?? "this item", draft });
  }

  function requestRemove(item: PurchaseOrderItem) {
    setPending({ type: "remove", itemId: item.id, productName: item.product?.name ?? "this item" });
  }

  function requestAdd(item: ProductPickerItem) {
    setPending({ type: "add", item });
  }

  async function handleConfirm(reason: string) {
    if (!pending) return;
    try {
      if (pending.type === "update") {
        const parsedQty = Number(pending.draft.qty);
        const parsedPrice = Number(pending.draft.unit_price);
        await updateMutation.mutateAsync({
          purchaseOrderId,
          itemId: pending.itemId,
          qty: Number.isFinite(parsedQty) ? parsedQty : undefined,
          unit_price: Number.isFinite(parsedPrice) ? parsedPrice : undefined,
          unit: pending.draft.unit || undefined,
          reason,
        });
        setEditingId(null);
      } else if (pending.type === "remove") {
        await removeMutation.mutateAsync({ purchaseOrderId, itemId: pending.itemId, reason });
      } else {
        await addMutation.mutateAsync({
          purchaseOrderId,
          product_id: pending.item.product_id,
          qty: pending.item.qty,
          unit_price: pending.item.unit_price,
          unit: pending.item.unit,
          reason,
        });
      }
    } catch {
      // mutation onError above already toasted the failure reason
    } finally {
      setPending(null);
    }
  }

  const dialogConfig = pending ? reasonDialogConfig(pending) : null;

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center">
          <p className="text-sm text-zinc-500">No items on this purchase order.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/60 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">SKU</th>
                <th className="w-24 px-4 py-2.5">Qty</th>
                <th className="w-28 px-4 py-2.5">Unit</th>
                <th className="w-32 px-4 py-2.5">Unit Price</th>
                <th className="w-32 px-4 py-2.5">Tax</th>
                <th className="w-28 px-4 py-2.5 text-right">Line Total</th>
                {showReceivedColumn && <th className="w-24 px-4 py-2.5 text-right">Received</th>}
                {canEdit && <th className="w-20 px-4 py-2.5" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {items.map((item) => {
                const isEditing = editingId === item.id;
                const lineTotal = item.qty * (item.unit_price ?? 0);
                const availableUnits = buildAvailableUnits(item);

                return (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5 text-zinc-200">{item.product?.name ?? "Unknown product"}</td>
                    <td className="px-4 py-2.5 text-zinc-500">{item.product?.sku ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={draft.qty}
                          onChange={(e) => setDraft((d) => ({ ...d, qty: e.target.value }))}
                          className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
                        />
                      ) : (
                        <span className="tabular-nums text-zinc-300">{item.qty}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {isEditing ? (
                        availableUnits.length > 0 ? (
                          <select
                            value={draft.unit}
                            onChange={(e) => setDraft((d) => ({ ...d, unit: e.target.value }))}
                            className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
                          >
                            {availableUnits.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={draft.unit}
                            onChange={(e) => setDraft((d) => ({ ...d, unit: e.target.value }))}
                            className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
                          />
                        )
                      ) : (
                        <span className="text-zinc-400">{item.unit ?? "—"}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={draft.unit_price}
                          onChange={(e) => setDraft((d) => ({ ...d, unit_price: e.target.value }))}
                          className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-2 text-sm text-white outline-none transition-colors duration-150 focus:border-cyan-500/50"
                        />
                      ) : (
                        <span className="tabular-nums text-zinc-300">{formatCurrency(item.unit_price ?? 0)}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-zinc-400">
                      {item.tax.isExempt || !item.tax.isTaxable
                        ? "Exempt"
                        : `${item.tax.taxRateName ?? "Tax"} (${item.tax.taxRate ?? 0}%)`}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-zinc-200">{formatCurrency(lineTotal)}</td>
                    {showReceivedColumn && (
                      <td className="px-4 py-2.5 text-right tabular-nums text-zinc-400">
                        {item.received_qty != null ? item.received_qty : "—"}
                      </td>
                    )}
                    {canEdit && (
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => requestSave(item)}
                                disabled={isMutating}
                                className="text-zinc-500 transition-colors duration-150 hover:text-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Check className="h-4 w-4" />
                                <span className="sr-only">Save</span>
                              </button>
                              <button
                                type="button"
                                onClick={cancelEdit}
                                disabled={isMutating}
                                className="text-zinc-500 transition-colors duration-150 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <X className="h-4 w-4" />
                                <span className="sr-only">Cancel</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                disabled={isMutating}
                                className="text-zinc-500 transition-colors duration-150 hover:text-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span className="sr-only">Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => requestRemove(item)}
                                disabled={isMutating}
                                className="text-zinc-500 transition-colors duration-150 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span className="sr-only">Remove</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {canEdit && (
        <ProductPicker
          onAdd={requestAdd}
          excludeProductIds={items.map((i) => i.product_id)}
          disabled={isMutating}
          supplierId={supplierId ?? undefined}
          locationId={locationId ?? undefined}
        />
      )}

      {pending && dialogConfig && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setPending(null)}
          title={dialogConfig.title}
          description={dialogConfig.description}
          actionLabel={dialogConfig.actionLabel}
          destructive={dialogConfig.destructive}
          isLoading={isMutating}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
}

function reasonDialogConfig(pending: PendingAction) {
  switch (pending.type) {
    case "update":
      return {
        title: "Update Item",
        description: `Update ${pending.productName} on this purchase order.`,
        actionLabel: "Save Changes",
        destructive: false,
      };
    case "remove":
      return {
        title: "Remove Item",
        description: `Remove ${pending.productName} from this purchase order?`,
        actionLabel: "Remove",
        destructive: true,
      };
    case "add":
      return {
        title: "Add Item",
        description: `Add ${pending.item.product.name} to this purchase order.`,
        actionLabel: "Add Item",
        destructive: false,
      };
  }
}

function buildAvailableUnits(item: PurchaseOrderItem): string[] {
  const conversions = item.product?.unitConversions ?? [];
  const names = conversions.map((c) => c.unit_name);
  if (item.unit && !names.includes(item.unit)) names.push(item.unit);
  return names;
}
