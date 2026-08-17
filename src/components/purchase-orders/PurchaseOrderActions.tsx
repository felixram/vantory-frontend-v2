"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Send,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck,
  Ban,
  RotateCcw,
  RefreshCcw,
  Unlock,
  Lock,
  Trash2,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ReasonDialog } from "@/components/ui/reason-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmailSupplierDialog } from "./EmailSupplierDialog";
import { ReceiveOrderDialog } from "./ReceiveOrderDialog";
import { InvoiceUploadButton } from "@/components/invoices/InvoiceUploadButton";
import { usePurchaseOrderActions } from "@/hooks/usePurchaseOrderActions";
import type { PurchaseOrderDetail, PurchaseOrderAllowedAction } from "@/types/purchaseOrder";

interface PurchaseOrderActionsProps {
  purchaseOrder: PurchaseOrderDetail;
}

type ReasonActionKey =
  | "submit_for_approval"
  | "approve"
  | "reject"
  | "mark_ordered"
  | "cancel"
  | "move_to_draft"
  | "resubmit"
  | "unlock"
  | "lock";

type Variant = "primary" | "neutral" | "destructive";

const REASON_ACTION_CONFIG: Record<
  ReasonActionKey,
  { label: string; icon: typeof Send; destructive?: boolean; minLength?: number; description?: string; variant: Variant }
> = {
  submit_for_approval: {
    label: "Submit for Approval",
    icon: Send,
    minLength: 0,
    description: "Optional: note anything the approver should know.",
    variant: "primary",
  },
  approve: {
    label: "Approve",
    icon: CheckCircle2,
    minLength: 0,
    description: "Optional: note why, if useful for the record.",
    variant: "primary",
  },
  reject: { label: "Reject", icon: XCircle, destructive: true, variant: "destructive" },
  mark_ordered: {
    label: "Mark as Ordered",
    icon: Truck,
    minLength: 0,
    description: "Optional: note why, if useful for the record.",
    variant: "primary",
  },
  cancel: { label: "Cancel Order", icon: Ban, destructive: true, variant: "destructive" },
  move_to_draft: { label: "Move to Draft", icon: RotateCcw, variant: "neutral" },
  resubmit: {
    label: "Resubmit for Approval",
    icon: RefreshCcw,
    minLength: 0,
    description: "Optional: note what changed since the last submission.",
    variant: "primary",
  },
  unlock: { label: "Unlock for Editing", icon: Unlock, variant: "neutral" },
  lock: {
    label: "Lock",
    icon: Lock,
    minLength: 0,
    description: "Optional: note why you're re-locking this order.",
    variant: "neutral",
  },
};

const BUTTON_STYLES: Record<Variant, string> = {
  primary: "bg-gradient-to-r from-cyan-500 to-cyan-600 text-white shadow-lg shadow-cyan-500/20 hover:opacity-90",
  neutral: "border border-zinc-700 bg-zinc-800/50 text-zinc-200 hover:bg-zinc-800",
  destructive: "border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20",
};

/**
 * Renders one button per entry in `allowedActions` — never hand-rolled
 * role/status logic. This is the single source of truth for which PO
 * workflow actions are shown; `computeAllowedActions` on the backend is the
 * single source of truth for which ones are *allowed*.
 */
export function PurchaseOrderActions({ purchaseOrder }: PurchaseOrderActionsProps) {
  const router = useRouter();
  const actions = usePurchaseOrderActions();
  const [activeReasonAction, setActiveReasonAction] = useState<ReasonActionKey | null>(null);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const allowed = new Set<PurchaseOrderAllowedAction>(purchaseOrder.allowedActions);
  const canDelete = allowed.has("delete");
  const canEmail = allowed.has("email_supplier");
  const hasSupplierEmail = !!purchaseOrder.supplier?.email;

  const reasonActionHandlers: Record<ReasonActionKey, (id: string, reason: string) => Promise<unknown>> = {
    submit_for_approval: actions.submitForApproval,
    approve: actions.approve,
    reject: actions.reject,
    mark_ordered: actions.markOrdered,
    cancel: actions.cancel,
    move_to_draft: actions.moveToDraft,
    resubmit: actions.resubmit,
    unlock: actions.unlock,
    lock: actions.lock,
  };

  async function handleReasonConfirm(reason: string) {
    if (!activeReasonAction) return;
    try {
      await reasonActionHandlers[activeReasonAction](purchaseOrder.id, reason);
    } catch {
      // usePurchaseOrderActions already toasted the failure reason
    }
  }

  async function handleDelete() {
    try {
      await actions.deletePurchaseOrder(purchaseOrder.id);
      // The PO no longer exists after delete, so back to the list rather
      // than router.back() (which could re-land on this now-404ing detail
      // page) or router.refresh() (nothing left here to refresh).
      router.push("/purchase-orders");
    } catch {
      // usePurchaseOrderActions already toasted the failure reason
    }
  }

  const reasonKeys = (Object.keys(REASON_ACTION_CONFIG) as ReasonActionKey[]).filter((key) => allowed.has(key));
  const activeConfig = activeReasonAction ? REASON_ACTION_CONFIG[activeReasonAction] : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {reasonKeys.map((key) => {
        const config = REASON_ACTION_CONFIG[key];
        const Icon = config.icon;
        return (
          <button
            key={key}
            type="button"
            onClick={() => setActiveReasonAction(key)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors duration-150",
              BUTTON_STYLES[config.variant]
            )}
          >
            <Icon className="h-4 w-4" />
            {config.label}
          </button>
        );
      })}

      {allowed.has("mark_received") && (
        <button
          type="button"
          onClick={() => setReceiveOpen(true)}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors duration-150",
            BUTTON_STYLES.primary
          )}
        >
          <PackageCheck className="h-4 w-4" />
          Receive Order
        </button>
      )}

      {canEmail && (
        <button
          type="button"
          onClick={() => setEmailOpen(true)}
          disabled={!hasSupplierEmail}
          title={hasSupplierEmail ? undefined : "Supplier has no email on file"}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors duration-150 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Mail className="h-4 w-4" />
          Email Supplier
        </button>
      )}

      {purchaseOrder.status === "RECEIVED" && (
        <InvoiceUploadButton purchaseOrderId={purchaseOrder.id} defaultLocationId={purchaseOrder.destination_location_id} />
      )}

      {canDelete && (
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors duration-150",
            BUTTON_STYLES.destructive
          )}
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </button>
      )}

      {activeReasonAction && activeConfig && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setActiveReasonAction(null)}
          title={activeConfig.label}
          description={activeConfig.description}
          actionLabel={activeConfig.label}
          destructive={activeConfig.destructive}
          minLength={activeConfig.minLength}
          isLoading={actions.isLoading}
          onConfirm={handleReasonConfirm}
        />
      )}

      {allowed.has("mark_received") && (
        <ReceiveOrderDialog
          open={receiveOpen}
          onOpenChange={setReceiveOpen}
          purchaseOrderId={purchaseOrder.id}
          items={purchaseOrder.purchaseOrderItems}
        />
      )}

      <EmailSupplierDialog open={emailOpen} onOpenChange={setEmailOpen} purchaseOrderId={purchaseOrder.id} />

      {canDelete && (
        <ConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete Purchase Order?"
          description={`Delete "${purchaseOrder.po_number}"? This cannot be undone.`}
          destructive
          onConfirm={handleDelete}
          isLoading={actions.isLoading}
        />
      )}
    </div>
  );
}
