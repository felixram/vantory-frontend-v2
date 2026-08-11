"use client";

import Link from "next/link";
import { AlertTriangle, X } from "lucide-react";

interface ExistingPurchaseOrderNoticeProps {
  // `status` comes back as a plain string from checkExistingPO (a raw DB
  // column read, not narrowed to the PurchaseOrderStatus union) — it's only
  // ever used here for display, so no need to force it through that type.
  po: { id: string; po_number: string; status: string; itemCount: number };
  onDismiss: () => void;
}

/**
 * Non-blocking heads-up shown once Supplier + Location are both picked and
 * purchaseOrder.checkExisting finds a non-terminal PO (DRAFT/PENDING_APPROVAL/
 * APPROVED) for that exact pair. Doesn't stop the user from continuing —
 * just makes sure they don't end up with two POs for the same supplier+
 * location by accident. v1 had a full consolidation-dialog flow here; this
 * is the deliberately simplified v2 version.
 */
export function ExistingPurchaseOrderNotice({ po, onDismiss }: ExistingPurchaseOrderNoticeProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
      <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-medium text-amber-200">
          An open purchase order already exists for this supplier and location
        </p>
        <p className="text-xs text-amber-200/70">
          {po.po_number} · {po.status.replace(/_/g, " ")} · {po.itemCount} item{po.itemCount === 1 ? "" : "s"}
        </p>
        <div className="flex items-center gap-3 pt-1">
          <Link
            href={`/purchase-orders/${po.id}`}
            className="text-xs font-medium text-amber-300 underline-offset-2 hover:underline"
          >
            View existing PO
          </Link>
          <button
            type="button"
            onClick={onDismiss}
            className="text-xs font-medium text-zinc-400 transition-colors duration-150 hover:text-white"
          >
            Continue creating a new one
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="flex-shrink-0 text-zinc-500 transition-colors duration-150 hover:text-white"
      >
        <X className="h-4 w-4" />
        <span className="sr-only">Dismiss</span>
      </button>
    </div>
  );
}
