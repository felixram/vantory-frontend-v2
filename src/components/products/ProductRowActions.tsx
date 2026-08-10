"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Edit2, Eye, MoreHorizontal, Percent, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ProductFormDialog } from "./ProductFormDialog";
import { trpc } from "@/lib/trpc";
import type { Product } from "./ProductsTable";

function Soon() {
  return <span className="ml-auto text-[10px] font-medium uppercase tracking-wide text-zinc-600">Soon</span>;
}

export function ProductRowActions({ product }: { product: Product }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const deleteMutation = trpc.product.delete.useMutation({
    onSuccess: () => {
      toast.success("Product deleted");
      // Keeps the Recently Deleted dialog's Restorable/Activity tabs correct
      // if it's already open elsewhere on the page, mirroring restore's own
      // invalidation in RecentlyDeletedDialog.tsx.
      utils.product.getDeleted.invalidate();
      utils.product.getAuditLog.invalidate();
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete product");
    },
  });

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync({ productId: product.id });
    } catch {
      // onError above already toasted the reason (e.g. blocked by stock/POs)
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
          <DropdownMenuItem onSelect={() => router.push(`/products/${product.id}`)}>
            <Eye className="mr-2 h-4 w-4 text-cyan-400" />
            View Details
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Edit2 className="mr-2 h-4 w-4 text-amber-400" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem disabled className="opacity-50">
            <Percent className="mr-2 h-4 w-4 text-emerald-400" />
            Tax Settings
            <Soon />
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-rose-400" onSelect={() => setDeleteOpen(true)}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ProductFormDialog open={editOpen} onOpenChange={setEditOpen} product={product} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Product?"
        description={`Delete "${product.name}"? This removes it from your catalog. You can restore it from "Recently Deleted" within 24 hours.`}
        destructive
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}
