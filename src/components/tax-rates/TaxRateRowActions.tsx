"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Edit2, MoreHorizontal, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TaxRateFormDialog } from "./TaxRateFormDialog";
import { trpc } from "@/lib/trpc";
import type { TaxRate } from "./TaxRatesTable";

function usageDescription(taxRateName: string, usage?: { products: number; categories: number; locations: number }) {
  if (!usage) {
    return `Delete "${taxRateName}"? You can restore it from "Recently Deleted" within 24 hours.`;
  }

  const parts: string[] = [];
  if (usage.products > 0) parts.push(`${usage.products} product${usage.products === 1 ? "" : "s"}`);
  if (usage.categories > 0) parts.push(`${usage.categories} categor${usage.categories === 1 ? "y" : "ies"}`);
  if (usage.locations > 0) parts.push(`${usage.locations} location${usage.locations === 1 ? "" : "s"}`);

  if (parts.length === 0) {
    return `Delete "${taxRateName}"? You can restore it from "Recently Deleted" within 24 hours.`;
  }

  return `"${taxRateName}" is currently used by ${parts.join(", ")} — deleting it will drop those references to 0% tax. You can restore it from "Recently Deleted" within 24 hours.`;
}

export function TaxRateRowActions({ taxRate }: { taxRate: TaxRate }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Lazily fetched only once the delete dialog is actually open, so
  // browsing the list doesn't fire 3 extra COUNT queries per row.
  const { data: detail } = trpc.taxRate.getById.useQuery({ id: taxRate.id }, { enabled: deleteOpen });

  const deleteMutation = trpc.taxRate.delete.useMutation({
    onSuccess: () => {
      toast.success("Tax rate deleted");
      utils.taxRate.getAll.invalidate();
      // Keeps the Recently Deleted dialog's Restorable/Activity tabs correct
      // if it's already open elsewhere on the page, mirroring restore's own
      // invalidation in RecentlyDeletedTaxRatesDialog.tsx.
      utils.taxRate.getDeleted.invalidate();
      utils.taxRate.getAuditLog.invalidate();
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete tax rate");
    },
  });

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync({ id: taxRate.id });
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

      <TaxRateFormDialog open={editOpen} onOpenChange={setEditOpen} taxRate={taxRate} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Tax Rate?"
        description={usageDescription(taxRate.name, detail?.usage)}
        destructive
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}
