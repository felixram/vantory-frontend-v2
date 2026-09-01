"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Building2, ClipboardList, ExternalLink } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useSuppliers } from "@/hooks/useSuppliers";
import { usePurchaseOrdersForSupplier } from "@/hooks/usePurchaseOrdersForSupplier";
import { Combobox } from "@/components/products/Combobox";
import { cn } from "@/lib/utils";

interface InvoiceMatchEditorProps {
  invoiceId: string;
  matchedSupplierId: string | null;
  matchedPurchaseOrderId: string | null;
  matchedPurchaseOrderNumber: string | null;
}

/** Editable supplier + matched-PO cards for a REVIEW/MATCHED invoice — the interactive counterpart to the static cards phase 1 built. */
export function InvoiceMatchEditor({
  invoiceId,
  matchedSupplierId,
  matchedPurchaseOrderId,
  matchedPurchaseOrderNumber,
}: InvoiceMatchEditorProps) {
  const router = useRouter();
  const { suppliers } = useSuppliers();
  const [supplierId, setSupplierId] = useState(matchedSupplierId ?? "");
  const [poId, setPoId] = useState(matchedPurchaseOrderId ?? "");
  const { purchaseOrders, isLoading: isLoadingPOs } = usePurchaseOrdersForSupplier(supplierId || null);

  // Non-blocking nudge: poMatcher's auto-match only fires above a 0.3 item-
  // overlap score, so a reviewer can easily miss a real open PO for this
  // supplier. Only relevant while nothing is matched yet.
  const { data: openPOSuggestion } = trpc.invoice.suggestOpenPO.useQuery(
    { supplierId },
    { enabled: !!supplierId && !poId }
  );
  const suggestion = openPOSuggestion?.suggestion;

  // Local state is seeded from props once and updated optimistically on
  // every change (below) — no need to resync from props via an effect,
  // since a solo editor's own change already keeps the two in lockstep,
  // and router.refresh() after a successful mutation just confirms it.
  const updateMutation = trpc.invoice.updateMatch.useMutation({
    onSuccess: () => router.refresh(),
    onError: (err) => toast.error(err.message || "Failed to update match"),
  });

  function handleSupplierChange(id: string) {
    if (id === supplierId) return; // reselecting the same supplier is a no-op — must not clear an already-correct PO match
    setSupplierId(id);
    setPoId(""); // a PO belongs to one supplier — clear it locally until the refreshed data confirms the new pairing
    updateMutation.mutate({ invoiceId, supplierId: id || null, purchaseOrderId: null });
  }

  function handlePoChange(id: string) {
    if (id === poId) return; // reselecting the same PO is a no-op — avoid an unnecessary rematch/discrepancy recompute
    setPoId(id);
    updateMutation.mutate({ invoiceId, purchaseOrderId: id || null });
  }

  const poStatusLabels: Record<string, string> = {
    ORDERED: "",
    PARTIALLY_RECEIVED: " · Partially received",
    RECEIVED: " · Received",
  };
  // `purchaseOrders` comes back newest-first, so the first RECEIVED one is
  // the most recently received PO for this supplier — call it out so the
  // reviewer can tell the just-arrived order from older received ones.
  const lastReceivedPoId = purchaseOrders.find((po) => po.status === "RECEIVED")?.id;
  const poOptions = purchaseOrders.map((po) => ({
    id: po.id,
    name:
      (po.po_number || po.id.slice(0, 8)) +
      (po.id === lastReceivedPoId ? " · Received (latest)" : poStatusLabels[po.status] ?? ""),
  }));
  const selectedPoStatus = purchaseOrders.find((po) => po.id === poId)?.status;
  // Guarantee the currently-matched PO always resolves to a label, even
  // before the supplier-scoped fetch above has loaded (or if it's since
  // fallen outside that scope) — otherwise the Combobox shows a blank value.
  if (matchedPurchaseOrderId && matchedPurchaseOrderId === poId && !poOptions.some((o) => o.id === matchedPurchaseOrderId)) {
    poOptions.unshift({ id: matchedPurchaseOrderId, name: matchedPurchaseOrderNumber || matchedPurchaseOrderId.slice(0, 8) });
  }

  return (
    <>
      {/* Matched Supplier */}
      <div className={cn("rounded-2xl border p-5", matchedSupplierId ? "border-indigo-900/20 bg-zinc-900/80" : "border-amber-500/20 bg-amber-500/5")}>
        <div className="flex items-center gap-2">
          <Building2 className={cn("h-4 w-4", matchedSupplierId ? "text-indigo-400" : "text-amber-400")} />
          <h3 className="text-sm font-medium text-zinc-400">Matched Supplier</h3>
        </div>
        <div className="mt-2">
          <Combobox
            value={supplierId}
            options={suppliers}
            onChange={handleSupplierChange}
            placeholder="Select supplier..."
            clearLabel="No supplier"
            disabled={updateMutation.isPending}
          />
          {!matchedSupplierId && !supplierId && <p className="mt-1.5 text-xs text-amber-400">No supplier matched</p>}
        </div>
      </div>

      {/* Matched PO */}
      <div className={cn("rounded-2xl border p-5", matchedPurchaseOrderId ? "border-indigo-900/20 bg-zinc-900/80" : "border-amber-500/20 bg-amber-500/5")}>
        <div className="flex items-center gap-2">
          <ClipboardList className={cn("h-4 w-4", matchedPurchaseOrderId ? "text-indigo-400" : "text-amber-400")} />
          <h3 className="text-sm font-medium text-zinc-400">Matched Purchase Order</h3>
        </div>
        <div className="mt-2">
          <Combobox
            value={poId}
            options={poOptions}
            onChange={handlePoChange}
            placeholder={supplierId ? "Select PO..." : "Select a supplier first"}
            clearLabel="No purchase order"
            disabled={updateMutation.isPending || !supplierId}
            isLoading={isLoadingPOs}
          />
          {!matchedPurchaseOrderId && !poId && <p className="mt-1.5 text-xs text-amber-400">No purchase order matched</p>}
          {poId && selectedPoStatus === "RECEIVED" && (
            <p className="mt-1.5 text-xs text-zinc-500">
              This PO is already received. Confirming reconciles it to the invoice — prices and
              received quantities are corrected, and only the qty difference vs what was already
              received is applied to stock.
            </p>
          )}
          {!matchedPurchaseOrderId && !poId && suggestion && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/5 px-2.5 py-1.5">
              <span className="text-xs text-indigo-300">
                {suggestion.po_number || suggestion.id.slice(0, 8)} is open for this supplier
              </span>
              <button
                type="button"
                onClick={() => handlePoChange(suggestion.id)}
                disabled={updateMutation.isPending}
                className="shrink-0 text-xs font-medium text-indigo-400 hover:text-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Match it
              </button>
            </div>
          )}
          {matchedPurchaseOrderId && matchedPurchaseOrderId === poId && (
            <Link href={`/purchase-orders/${matchedPurchaseOrderId}`} className="mt-1.5 inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
              <ExternalLink className="h-3 w-3" />
              View PO
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
