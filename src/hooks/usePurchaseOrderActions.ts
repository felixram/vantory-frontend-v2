"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import type { PurchaseOrderStatus } from "@/types/purchaseOrder";

interface ReceivedItemInput {
  itemId: string;
  receivedQty: number;
  notes?: string;
}

/**
 * Single place for every PO status-transition mutation (submit, approve,
 * reject, mark ordered/received, cancel, move to draft, resubmit) plus
 * unlock/lock/delete. Both the Detail page and the Approvals queue trigger
 * approve/reject — v1 had two separate implementations of that action with
 * different reason-capture UX (a documented drift bug). Routing both pages
 * through this one hook keeps them identical by construction.
 */
export function usePurchaseOrderActions() {
  const router = useRouter();

  const updateMutation = trpc.purchaseOrder.update.useMutation({
    onError: (error) => toast.error(error.message || "Failed to update purchase order"),
    onSuccess: () => router.refresh(),
  });

  const unlockMutation = trpc.purchaseOrder.unlock.useMutation({
    onError: (error) => toast.error(error.message || "Failed to unlock purchase order"),
    onSuccess: () => {
      toast.success("Purchase order unlocked");
      router.refresh();
    },
  });

  const lockMutation = trpc.purchaseOrder.lock.useMutation({
    onError: (error) => toast.error(error.message || "Failed to lock purchase order"),
    onSuccess: () => {
      toast.success("Purchase order locked");
      router.refresh();
    },
  });

  const deleteMutation = trpc.purchaseOrder.delete.useMutation({
    onError: (error) => toast.error(error.message || "Failed to delete purchase order"),
  });

  function updateStatus(purchaseOrderId: string, status: PurchaseOrderStatus, reason: string, successMessage: string) {
    return updateMutation.mutateAsync({ purchaseOrderId, status, reason }).then((result) => {
      toast.success(successMessage);
      return result;
    });
  }

  return {
    submitForApproval: (id: string, reason: string) =>
      updateStatus(id, "PENDING_APPROVAL", reason, "Submitted for approval"),
    approve: (id: string, reason: string) => updateStatus(id, "APPROVED", reason, "Purchase order approved"),
    reject: (id: string, reason: string) => updateStatus(id, "REJECTED", reason, "Purchase order rejected"),
    markOrdered: (id: string, reason: string) => updateStatus(id, "ORDERED", reason, "Marked as ordered"),
    markReceived: (id: string, reason: string, receivedItems?: ReceivedItemInput[]) =>
      updateMutation
        .mutateAsync({ purchaseOrderId: id, status: "RECEIVED", reason, receivedItems })
        .then((result) => {
          // The server computes the real outcome from item coverage — it
          // may not be the full "RECEIVED" the client asked for.
          toast.success(
            result.status === "PARTIALLY_RECEIVED"
              ? "Purchase order partially received — items still outstanding"
              : "Purchase order received"
          );
          return result;
        }),
    cancel: (id: string, reason: string) => updateStatus(id, "CANCELLED", reason, "Purchase order cancelled"),
    moveToDraft: (id: string, reason: string) => updateStatus(id, "DRAFT", reason, "Moved back to draft"),
    resubmit: (id: string, reason: string) => updateStatus(id, "PENDING_APPROVAL", reason, "Resubmitted for approval"),
    changeSupplier: (id: string, supplierId: string, reason: string) =>
      updateMutation.mutateAsync({ purchaseOrderId: id, supplier_id: supplierId, reason }).then((result) => {
        toast.success("Supplier updated");
        return result;
      }),
    changeDestination: (id: string, locationId: string, reason: string) =>
      updateMutation.mutateAsync({ purchaseOrderId: id, destination_location_id: locationId, reason }).then((result) => {
        toast.success("Destination updated");
        return result;
      }),
    unlock: (id: string, reason: string) => unlockMutation.mutateAsync({ id, reason }),
    lock: (id: string, reason?: string) => lockMutation.mutateAsync({ id, reason }),
    deletePurchaseOrder: (purchaseOrderId: string) =>
      deleteMutation.mutateAsync({ purchaseOrderId }).then((result) => {
        toast.success("Purchase order deleted");
        return result;
      }),
    isLoading:
      updateMutation.isPending || unlockMutation.isPending || lockMutation.isPending || deleteMutation.isPending,
  };
}
