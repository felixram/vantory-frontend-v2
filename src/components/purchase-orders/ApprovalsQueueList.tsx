"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckSquare, Eye, ThumbsDown, ThumbsUp } from "lucide-react";
import { PurchaseOrderStatusBadge } from "./PurchaseOrderStatusBadge";
import { ReasonDialog } from "@/components/ui/reason-dialog";
import { usePurchaseOrderActions } from "@/hooks/usePurchaseOrderActions";
import type { PurchaseOrderListItem } from "@/types/purchaseOrder";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function ApprovalsQueueList({ purchaseOrders }: { purchaseOrders: PurchaseOrderListItem[] }) {
  return (
    <div className="space-y-3">
      {purchaseOrders.map((po) => (
        <ApprovalCard key={po.id} purchaseOrder={po} />
      ))}
    </div>
  );
}

function ApprovalCard({ purchaseOrder: po }: { purchaseOrder: PurchaseOrderListItem }) {
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const { approve, reject, isLoading } = usePurchaseOrderActions();

  const canApprove = po.allowedActions.includes("approve");
  const canReject = po.allowedActions.includes("reject");

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-5">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="truncate font-medium text-white" title={po.po_number}>
              {po.po_number}
            </span>
            <PurchaseOrderStatusBadge status={po.status} />
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-zinc-400">
            <span>
              Supplier: <span className="text-zinc-300">{po.supplier?.name ?? "—"}</span>
            </span>
            <span>
              Location: <span className="text-zinc-300">{po.destinationLocation?.name ?? "—"}</span>
            </span>
            <span>
              Items: <span className="tabular-nums text-zinc-300">{po.itemsCount}</span>
            </span>
            <span>
              Total: <span className="tabular-nums text-zinc-300">{formatCurrency(po.total)}</span>
            </span>
            <span>
              Created: <span className="text-zinc-300">{formatDate(po.createdAt)}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <Link
            href={`/purchase-orders/${po.id}`}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/50 px-3.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
          >
            <Eye className="h-4 w-4" />
            View Details
          </Link>

          {canReject && (
            <button
              onClick={() => setRejectOpen(true)}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-br from-rose-500/20 to-rose-600/10 px-3.5 text-sm font-medium text-rose-400 ring-1 ring-inset ring-rose-500/25 transition-colors duration-150 hover:from-rose-500/30 hover:to-rose-600/20"
            >
              <ThumbsDown className="h-4 w-4" />
              Reject
            </button>
          )}

          {canApprove && (
            <button
              onClick={() => setApproveOpen(true)}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-3.5 text-sm font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors duration-150 hover:from-cyan-500/30 hover:to-cyan-600/20"
            >
              <ThumbsUp className="h-4 w-4" />
              Approve
            </button>
          )}
        </div>
      </div>

      {canApprove && (
        <ReasonDialog
          open={approveOpen}
          onOpenChange={setApproveOpen}
          title={`Approve ${po.po_number}?`}
          description="This will move the purchase order to Approved."
          actionLabel="Approve"
          isLoading={isLoading}
          placeholder="Explain why this order is approved..."
          onConfirm={async (reason) => {
            await approve(po.id, reason);
          }}
        />
      )}

      {canReject && (
        <ReasonDialog
          open={rejectOpen}
          onOpenChange={setRejectOpen}
          title={`Reject ${po.po_number}?`}
          description="This will move the purchase order to Rejected."
          actionLabel="Reject"
          destructive
          isLoading={isLoading}
          placeholder="Explain why this order is rejected..."
          onConfirm={async (reason) => {
            await reject(po.id, reason);
          }}
        />
      )}
    </div>
  );
}

export function ApprovalsQueueEmptyState() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <CheckSquare className="h-6 w-6 text-zinc-600" />
      </div>
      <p className="text-sm font-medium text-zinc-400">Nothing awaiting approval</p>
      <p className="mt-1 text-xs text-zinc-600">Purchase orders submitted for approval will show up here</p>
    </div>
  );
}
