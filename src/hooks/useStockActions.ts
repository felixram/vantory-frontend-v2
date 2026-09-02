"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import type { StockAdjustmentReason } from "@/lib/stockAdjustmentReason";

interface AdjustInput {
  stock_id: string;
  mode: "delta" | "set";
  change_qty?: number;
  target_qty?: number;
  reason_code: StockAdjustmentReason;
  note?: string;
  unit_name?: string;
}

function buildAdjustToast(input: AdjustInput): string {
  const unit = input.unit_name ? ` ${input.unit_name}` : "";
  if (input.mode === "set") {
    return `Stock set to ${input.target_qty}${unit}`;
  }
  const n = input.change_qty ?? 0;
  return n >= 0 ? `Added ${n}${unit} to stock` : `Removed ${Math.abs(n)}${unit} from stock`;
}

/**
 * Single place for every Stock mutation (create, adjust, transfer, set
 * minimum/par/expected-usage, archive, restore). v1 had two different
 * action sets available from the List row menu vs. the Detail page's quick
 * actions — routing both through this one hook, same as
 * usePurchaseOrderActions.ts for Purchase Orders, makes "one canonical
 * action set" structural instead of a convention to remember.
 */
export function useStockActions() {
  const router = useRouter();

  function withToast<T>(promise: Promise<T>, successMessage: string) {
    return promise.then((result) => {
      toast.success(successMessage);
      router.refresh();
      return result;
    });
  }

  const createMutation = trpc.stock.create.useMutation({
    onError: (error) => toast.error(error.message || "Failed to create stock record"),
  });
  const adjustMutation = trpc.stock.adjust.useMutation({
    onError: (error) => toast.error(error.message || "Failed to adjust stock"),
  });
  const transferMutation = trpc.stock.transfer.useMutation({
    onError: (error) => toast.error(error.message || "Failed to transfer stock"),
  });
  const setMinimumLevelMutation = trpc.stock.setMinimumLevel.useMutation({
    onError: (error) => toast.error(error.message || "Failed to set minimum stock level"),
  });
  const setParLevelMutation = trpc.stock.setParLevel.useMutation({
    onError: (error) => toast.error(error.message || "Failed to set par level"),
  });
  const setExpectedUsageMutation = trpc.stock.setExpectedUsage.useMutation({
    onError: (error) => toast.error(error.message || "Failed to set expected usage"),
  });
  const archiveMutation = trpc.stock.archive.useMutation({
    onError: (error) => toast.error(error.message || "Failed to archive stock"),
  });
  const restoreMutation = trpc.stock.restore.useMutation({
    onError: (error) => toast.error(error.message || "Failed to restore stock"),
  });

  return {
    create: (input: {
      product_id: string;
      location_id: string;
      qty: number;
      minimumStockLevel?: number;
      parLevel?: number;
      unit_name?: string;
    }) => withToast(createMutation.mutateAsync(input), "Stock record created"),

    adjust: (input: AdjustInput) => withToast(adjustMutation.mutateAsync(input), buildAdjustToast(input)),

    transfer: (input: {
      product_id: string;
      from_location_id: string;
      to_location_id: string;
      qty: number;
      reason: string;
    }) => withToast(transferMutation.mutateAsync(input), "Stock transferred"),

    setMinimumLevel: (input: { stock_id: string; minimumStockLevel: number; unit_name?: string }) =>
      withToast(setMinimumLevelMutation.mutateAsync(input), "Minimum stock level updated"),

    setParLevel: (input: { stock_id: string; parLevel: number; unit_name?: string }) =>
      withToast(setParLevelMutation.mutateAsync(input), "Par level updated"),

    setExpectedUsage: (input: { stock_id: string; expectedUsage: number; unit_name?: string }) =>
      withToast(setExpectedUsageMutation.mutateAsync(input), "Expected usage updated"),

    archive: (stock_id: string) => withToast(archiveMutation.mutateAsync({ stock_id }), "Stock archived"),

    restore: (stock_id: string) => withToast(restoreMutation.mutateAsync({ stock_id }), "Stock restored"),

    isLoading:
      createMutation.isPending ||
      adjustMutation.isPending ||
      transferMutation.isPending ||
      setMinimumLevelMutation.isPending ||
      setParLevelMutation.isPending ||
      setExpectedUsageMutation.isPending ||
      archiveMutation.isPending ||
      restoreMutation.isPending,
  };
}
