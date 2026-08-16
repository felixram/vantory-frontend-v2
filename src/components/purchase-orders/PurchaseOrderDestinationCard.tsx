"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import type { PurchaseOrderDetail } from "@/types/purchaseOrder";
import { ChangeDestinationDialog } from "./ChangeDestinationDialog";

export function PurchaseOrderDestinationCard({ purchaseOrder }: { purchaseOrder: PurchaseOrderDetail }) {
  const [open, setOpen] = useState(false);
  const canEditHeader = purchaseOrder.allowedActions.includes("edit_header");

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Destination</h2>
        {canEditHeader && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition-colors duration-150 hover:bg-zinc-800 hover:text-cyan-400"
            title="Change delivery location"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {purchaseOrder.destinationLocation ? (
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-zinc-500">Location</dt>
            <dd className="text-right text-zinc-300">{purchaseOrder.destinationLocation.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-zinc-500">Address</dt>
            <dd className="text-right text-zinc-300">{purchaseOrder.destinationLocation.address}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-zinc-500">City</dt>
            <dd className="text-zinc-300">{purchaseOrder.destinationLocation.city || "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-zinc-500">Postal Code</dt>
            <dd className="text-zinc-300">{purchaseOrder.destinationLocation.postalCode || "—"}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-sm text-zinc-500">No destination location set</p>
      )}

      <ChangeDestinationDialog
        open={open}
        onOpenChange={setOpen}
        purchaseOrderId={purchaseOrder.id}
        currentLocationId={purchaseOrder.destination_location_id}
      />
    </div>
  );
}
