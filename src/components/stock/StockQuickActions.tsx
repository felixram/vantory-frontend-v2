"use client";

import { useState } from "react";
import { SlidersHorizontal, ArrowLeftRight, ArrowDownToLine, Target, TrendingUp, Archive, RotateCcw } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useStockActions } from "@/hooks/useStockActions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AdjustStockDialog } from "@/components/stock/AdjustStockDialog";
import { TransferStockDialog } from "@/components/stock/TransferStockDialog";
import { SetStockFieldDialog } from "@/components/stock/SetStockFieldDialog";

interface StockQuickActionsStock {
  id: string;
  productId: string;
  productName: string;
  qty: number;
  location_id: string;
  locationName: string | null;
  baseUnitName: string | null;
  minimumStockLevel: number | null;
  parLevel: number | null;
  expectedUsage: number | null;
  isArchived: boolean;
}

interface StockQuickActionsProps {
  stock: StockQuickActionsStock;
}

type SetFieldKey = "minimumStockLevel" | "parLevel" | "expectedUsage";

const SET_FIELD_CONFIG: Record<SetFieldKey, { label: string; icon: typeof Target }> = {
  minimumStockLevel: { label: "Set Minimum", icon: ArrowDownToLine },
  parLevel: { label: "Set Par", icon: Target },
  expectedUsage: { label: "Set Expected Usage", icon: TrendingUp },
};

const NEUTRAL_BUTTON =
  "inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors duration-150 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50";
const PRIMARY_BUTTON =
  "inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-3.5 py-2 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";
const DESTRUCTIVE_BUTTON =
  "inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-sm font-medium text-rose-400 transition-colors duration-150 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Quick-action bank for the Stock detail page: Adjust/Transfer/Set
 * Minimum/Set Par/Set Expected Usage/Archive/Restore. Every mutation goes
 * through useStockActions, the single canonical action set shared with the
 * List page's row menu. Transfer is gated to admins client-side (mirroring
 * the server-side MANAGER rejection); everything else is left to the
 * backend's own location-access check rather than duplicated here.
 */
export function StockQuickActions({ stock }: StockQuickActionsProps) {
  const { isAdmin } = useAuth();
  const { archive, restore, isLoading } = useStockActions();

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [activeSetField, setActiveSetField] = useState<SetFieldKey | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  async function handleRestore() {
    try {
      await restore(stock.id);
    } catch {
      // useStockActions already toasted the failure reason
    }
  }

  async function handleArchive() {
    await archive(stock.id);
  }

  const setFieldKeys = Object.keys(SET_FIELD_CONFIG) as SetFieldKey[];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => setAdjustOpen(true)} className={PRIMARY_BUTTON}>
        <SlidersHorizontal className="h-4 w-4" />
        Adjust Stock
      </button>

      {isAdmin && (
        <button type="button" onClick={() => setTransferOpen(true)} className={NEUTRAL_BUTTON}>
          <ArrowLeftRight className="h-4 w-4" />
          Transfer Stock
        </button>
      )}

      {setFieldKeys.map((key) => {
        const config = SET_FIELD_CONFIG[key];
        const Icon = config.icon;
        return (
          <button key={key} type="button" onClick={() => setActiveSetField(key)} className={NEUTRAL_BUTTON}>
            <Icon className="h-4 w-4" />
            {config.label}
          </button>
        );
      })}

      {stock.isArchived ? (
        <button type="button" onClick={handleRestore} disabled={isLoading} className={NEUTRAL_BUTTON}>
          <RotateCcw className="h-4 w-4" />
          Restore
        </button>
      ) : (
        <button type="button" onClick={() => setArchiveOpen(true)} className={DESTRUCTIVE_BUTTON}>
          <Archive className="h-4 w-4" />
          Archive
        </button>
      )}

      <AdjustStockDialog
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        stock={{
          id: stock.id,
          productId: stock.productId,
          productName: stock.productName,
          qty: stock.qty,
          locationId: stock.location_id || null,
          locationName: stock.locationName,
          baseUnitName: stock.baseUnitName,
          minimumStockLevel: stock.minimumStockLevel,
          parLevel: stock.parLevel,
        }}
      />

      {isAdmin && (
        <TransferStockDialog
          open={transferOpen}
          onOpenChange={setTransferOpen}
          stock={{
            productId: stock.productId,
            productName: stock.productName,
            location_id: stock.location_id,
            qty: stock.qty,
            baseUnitName: stock.baseUnitName,
          }}
        />
      )}

      {activeSetField && (
        <SetStockFieldDialog
          open
          onOpenChange={(open) => !open && setActiveSetField(null)}
          stock={{ id: stock.id, productId: stock.productId, productName: stock.productName }}
          field={activeSetField}
          label={SET_FIELD_CONFIG[activeSetField].label.replace("Set ", "")}
          currentValue={stock[activeSetField]}
        />
      )}

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Archive Stock Record?"
        description={`Archive the stock record for "${stock.productName}"? It can be restored later.`}
        destructive
        confirmText="Archive"
        onConfirm={handleArchive}
        isLoading={isLoading}
      />
    </div>
  );
}
