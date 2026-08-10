"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Edit2, Eye, MoreHorizontal, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SupplierFormDialog } from "./SupplierFormDialog";
import { trpc } from "@/lib/trpc";
import type { Supplier } from "./SuppliersTable";

export function SupplierRowActions({ supplier }: { supplier: Supplier }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const deleteMutation = trpc.supplier.delete.useMutation({
    onSuccess: () => {
      toast.success("Supplier deleted");
      utils.supplier.getAll.invalidate();
      // Keeps the Recently Deleted dialog's Restorable/Activity tabs correct
      // if it's already open elsewhere on the page, mirroring restore's own
      // invalidation in RecentlyDeletedDialog.tsx.
      utils.supplier.getDeleted.invalidate();
      utils.supplier.getAuditLog.invalidate();
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete supplier");
    },
  });

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync({ id: supplier.id });
    } catch {
      // onError above already toasted the reason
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
          <DropdownMenuItem onSelect={() => router.push(`/suppliers/${supplier.id}`)}>
            <Eye className="mr-2 h-4 w-4 text-cyan-400" />
            View Details
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Edit2 className="mr-2 h-4 w-4 text-amber-400" />
            Edit
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-rose-400" onSelect={() => setDeleteOpen(true)}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SupplierFormDialog open={editOpen} onOpenChange={setEditOpen} supplier={supplier} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Supplier?"
        description={`Delete "${supplier.name}"? This removes it from your supplier list. You can restore it from "Recently Deleted" within 24 hours.`}
        destructive
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}
