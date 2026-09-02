"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ArrowUpDown, Archive, Eye, MoreHorizontal, RotateCcw, Target, TrendingDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AdjustStockDialog } from "@/components/stock/AdjustStockDialog";
import { TransferStockDialog } from "@/components/stock/TransferStockDialog";
import { SetStockFieldDialog } from "@/components/stock/SetStockFieldDialog";
import { useStockActions } from "@/hooks/useStockActions";
import { useAuth } from "@/hooks/useAuth";
import type { StockListItem } from "@/types/stock";

type SetFieldTarget = "minimumStockLevel" | "parLevel" | null;

interface StockRowActionsProps {
  stock: StockListItem;
  /** Whether the "Archived" filter is currently active — flips Archive to Restore for every row, since StockListItem doesn't expose deletedAt itself (mode:"list" rows are always uniformly archived-or-not per the active filter). */
  archived: boolean;
}

export function StockRowActions({ stock, archived }: StockRowActionsProps) {
  const router = useRouter();
  const { isAdmin, isElevated } = useAuth();
  const { archive, restore, isLoading } = useStockActions();
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [setFieldTarget, setSetFieldTarget] = useState<SetFieldTarget>(null);

  const hasProduct = Boolean(stock.productId && stock.product);
  const productName = stock.product?.name ?? "Unknown product";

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
          <DropdownMenuItem onSelect={() => router.push(`/stock/${stock.id}`)}>
            <Eye className="mr-2 h-4 w-4 text-cyan-400" />
            View Details
          </DropdownMenuItem>

          {hasProduct && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setAdjustOpen(true)}>
                <ArrowUpDown className="mr-2 h-4 w-4 text-cyan-400" />
                Adjust
              </DropdownMenuItem>

              {isAdmin && stock.location_id && (
                <DropdownMenuItem onSelect={() => setTransferOpen(true)}>
                  <ArrowLeftRight className="mr-2 h-4 w-4 text-cyan-400" />
                  Transfer
                </DropdownMenuItem>
              )}

              {isElevated && (
                <>
                  <DropdownMenuItem onSelect={() => setSetFieldTarget("minimumStockLevel")}>
                    <TrendingDown className="mr-2 h-4 w-4 text-amber-400" />
                    Set Minimum
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setSetFieldTarget("parLevel")}>
                    <Target className="mr-2 h-4 w-4 text-amber-400" />
                    Set Par
                  </DropdownMenuItem>
                </>
              )}
            </>
          )}

          {isElevated && (
            <>
              <DropdownMenuSeparator />
              {archived ? (
                <DropdownMenuItem disabled={isLoading} onSelect={() => restore(stock.id)}>
                  <RotateCcw className="mr-2 h-4 w-4 text-cyan-400" />
                  Restore
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem disabled={isLoading} className="text-rose-400" onSelect={() => archive(stock.id)}>
                  <Archive className="mr-2 h-4 w-4" />
                  Archive
                </DropdownMenuItem>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {hasProduct && (
        <>
          <AdjustStockDialog
            open={adjustOpen}
            onOpenChange={setAdjustOpen}
            stock={{
              id: stock.id,
              productId: stock.productId!,
              productName,
              qty: stock.qty,
              locationId: stock.location_id,
              locationName: stock.location?.name ?? null,
              baseUnitName: stock.product?.baseUnitName ?? null,
              minimumStockLevel: stock.minimumStockLevel,
              parLevel: stock.parLevel,
            }}
          />

          {isAdmin && stock.location_id && (
            <TransferStockDialog
              open={transferOpen}
              onOpenChange={setTransferOpen}
              stock={{
                productId: stock.productId!,
                productName,
                location_id: stock.location_id,
                qty: stock.qty,
                baseUnitName: stock.product?.baseUnitName ?? null,
              }}
            />
          )}

          <SetStockFieldDialog
            open={setFieldTarget === "minimumStockLevel"}
            onOpenChange={(open) => setSetFieldTarget(open ? "minimumStockLevel" : null)}
            stock={{ id: stock.id, productId: stock.productId!, productName }}
            field="minimumStockLevel"
            label="Minimum Level"
            currentValue={stock.minimumStockLevel}
          />

          <SetStockFieldDialog
            open={setFieldTarget === "parLevel"}
            onOpenChange={(open) => setSetFieldTarget(open ? "parLevel" : null)}
            stock={{ id: stock.id, productId: stock.productId!, productName }}
            field="parLevel"
            label="Par Level"
            currentValue={stock.parLevel}
          />
        </>
      )}
    </>
  );
}
