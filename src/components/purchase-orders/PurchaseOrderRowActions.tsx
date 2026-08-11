"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, MoreHorizontal, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { usePurchaseOrderActions } from "@/hooks/usePurchaseOrderActions";
import type { PurchaseOrderListItem } from "@/types/purchaseOrder";

export function PurchaseOrderRowActions({ purchaseOrder }: { purchaseOrder: PurchaseOrderListItem }) {
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { deletePurchaseOrder, isLoading } = usePurchaseOrderActions();
  const canDelete = purchaseOrder.allowedActions.includes("delete");

  async function handleDelete() {
    try {
      await deletePurchaseOrder(purchaseOrder.id);
      router.refresh();
    } catch {
      // usePurchaseOrderActions already toasted the failure reason
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors duration-150 hover:bg-zinc-800 hover:text-zinc-300">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Open actions</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => router.push(`/purchase-orders/${purchaseOrder.id}`)}>
            <Eye className="mr-2 h-4 w-4 text-cyan-400" />
            View Details
          </DropdownMenuItem>

          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-rose-400" onSelect={() => setDeleteOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {canDelete && (
        <ConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete Purchase Order?"
          description={`Delete "${purchaseOrder.po_number}"? This cannot be undone.`}
          destructive
          onConfirm={handleDelete}
          isLoading={isLoading}
        />
      )}
    </>
  );
}
