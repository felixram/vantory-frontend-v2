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
import { CategoryFormDialog } from "./CategoryFormDialog";
import { trpc } from "@/lib/trpc";
import type { Category } from "./CategoriesTable";

export function CategoryRowActions({ category }: { category: Category }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const deleteMutation = trpc.category.delete.useMutation({
    onSuccess: () => {
      toast.success("Category deleted");
      utils.category.getAll.invalidate();
      // Keeps the Recently Deleted dialog's Restorable/Activity tabs correct
      // if it's already open elsewhere on the page, mirroring restore's own
      // invalidation in RecentlyDeletedDialog.tsx.
      utils.category.getDeleted.invalidate();
      utils.category.getAuditLog.invalidate();
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete category");
    },
  });

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync({ id: category.id });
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
          <DropdownMenuItem onSelect={() => router.push(`/categories/${category.id}`)}>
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

      <CategoryFormDialog open={editOpen} onOpenChange={setEditOpen} category={category} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Category?"
        description={`Delete "${category.name}"? Products using this category will no longer be associated with it. You can restore it from "Recently Deleted" within 24 hours.`}
        destructive
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}
