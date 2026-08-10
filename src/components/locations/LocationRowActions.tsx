"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Edit2, Eye, MoreHorizontal, RotateCcw, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { LocationFormDialog } from "./LocationFormDialog";
import { trpc } from "@/lib/trpc";
import type { Location } from "./LocationsTable";

export function LocationRowActions({ location }: { location: Location }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const isDeleted = !!location.deletedAt;

  const deleteMutation = trpc.location.delete.useMutation({
    onSuccess: () => {
      toast.success("Location deleted");
      utils.location.getAll.invalidate();
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete location");
    },
  });

  const restoreMutation = trpc.location.restore.useMutation({
    onSuccess: () => {
      toast.success("Location restored");
      utils.location.getAll.invalidate();
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to restore location");
    },
  });

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync({ id: location.id });
    } catch {
      // onError above already toasted the reason (e.g. blocked by stock)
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
          <DropdownMenuItem onSelect={() => router.push(`/locations/${location.id}`)}>
            <Eye className="mr-2 h-4 w-4 text-cyan-400" />
            View Details
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          {isDeleted ? (
            <DropdownMenuItem
              onSelect={() => restoreMutation.mutate({ id: location.id })}
              disabled={restoreMutation.isPending}
            >
              <RotateCcw className="mr-2 h-4 w-4 text-cyan-400" />
              {restoreMutation.isPending ? "Restoring..." : "Restore"}
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                <Edit2 className="mr-2 h-4 w-4 text-amber-400" />
                Edit
              </DropdownMenuItem>

              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-rose-400" onSelect={() => setDeleteOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {!isDeleted && <LocationFormDialog open={editOpen} onOpenChange={setEditOpen} location={location} />}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Location?"
        description={`Delete "${location.name}"? This is blocked while it still holds stock — clear stock first. You can restore it later from the Status filter.`}
        destructive
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}
