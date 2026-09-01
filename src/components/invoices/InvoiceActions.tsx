"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { TRPCClientError } from "@trpc/client";
import { CheckCircle2, XCircle, RefreshCw, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReasonDialog } from "@/components/ui/reason-dialog";
import { INVOICE_REVIEW_STATES } from "@/lib/constants/invoiceStatus";

interface InvoiceActionsProps {
  invoiceId: string;
  status: string;
}

/** Confirm / Reject / Retry — the workflow-terminating actions for one invoice, mirrors PurchaseOrderActions.tsx's shape. */
export function InvoiceActions({ invoiceId, status }: InvoiceActionsProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [retryOpen, setRetryOpen] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const canReview = INVOICE_REVIEW_STATES.includes(status as (typeof INVOICE_REVIEW_STATES)[number]);
  const canRetry = status === "FAILED";

  const confirmMutation = trpc.invoice.confirm.useMutation({
    onSuccess: (result) => {
      toast.success(result.message ?? "Invoice confirmed");
      setConfirmError(null);
      router.refresh();
    },
    onError: (err) => {
      const message = err instanceof TRPCClientError ? err.message : "Failed to confirm invoice";
      setConfirmError(message);
    },
  });

  const rejectMutation = trpc.invoice.reject.useMutation({
    onSuccess: () => {
      toast.success("Invoice rejected");
      setConfirmError(null); // stale confirm-attempt error no longer applies once the invoice moves to REJECTED
      router.refresh();
    },
    onError: (err) => toast.error(err.message || "Failed to reject invoice"),
  });

  const retryMutation = trpc.invoice.retry.useMutation({
    onSuccess: () => {
      toast.success("Invoice retry initiated");
      setConfirmError(null); // same — the invoice is starting over from PENDING
      router.refresh();
    },
    onError: (err) => toast.error(err.message || "Failed to retry invoice"),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {canRetry && (
          <button
            type="button"
            onClick={() => setRetryOpen(true)}
            disabled={retryMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors duration-150 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        )}

        {canReview && (
          <>
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              disabled={rejectMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 px-3.5 py-2 text-sm font-medium text-white shadow-lg shadow-red-500/20 transition-all hover:shadow-red-500/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={confirmMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-3.5 py-2 text-sm font-medium text-white shadow-lg shadow-emerald-500/20 transition-all hover:shadow-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm
            </button>
          </>
        )}
      </div>

      {confirmError && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 animate-in fade-in duration-300">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <div>
              <p className="text-sm font-medium text-red-400">Failed to confirm invoice</p>
              <p className="mt-1 text-sm text-zinc-400">{confirmError}</p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm Invoice?"
        description="This will confirm the invoice and update stock levels based on the matched items. This action cannot be undone."
        onConfirm={async () => {
          try {
            await confirmMutation.mutateAsync({ invoiceId });
          } catch {
            // onError already captured the message into confirmError for the banner below
          }
        }}
        isLoading={confirmMutation.isPending}
        confirmText="Confirm Invoice"
      />

      <ReasonDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Reject Invoice"
        description="Please provide a reason for rejecting this invoice."
        placeholder="Reason for rejection..."
        actionLabel="Reject Invoice"
        destructive
        onConfirm={async (reason) => {
          try {
            await rejectMutation.mutateAsync({ invoiceId, reason });
          } catch {
            // onError already toasted the failure reason
          }
        }}
        isLoading={rejectMutation.isPending}
      />

      <ConfirmDialog
        open={retryOpen}
        onOpenChange={setRetryOpen}
        title="Retry Processing?"
        description="This will re-run extraction and matching for this invoice, discarding the current line items."
        onConfirm={async () => {
          try {
            await retryMutation.mutateAsync({ invoiceId });
          } catch {
            // onError already toasted the failure reason
          }
        }}
        isLoading={retryMutation.isPending}
        confirmText="Retry"
      />
    </div>
  );
}
