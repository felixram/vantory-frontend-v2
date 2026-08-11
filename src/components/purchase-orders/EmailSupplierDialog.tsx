"use client";

import { toast } from "sonner";
import { Copy, Mail, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";

interface EmailSupplierDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purchaseOrderId: string;
}

/**
 * `generateEmail` is a template generator only — there is no send-email
 * endpoint. This dialog surfaces the generated To/Subject/HTML body for the
 * user to copy or hand off to their own mail client (mailto: link, body
 * omitted since mailto doesn't support HTML).
 */
export function EmailSupplierDialog({ open, onOpenChange, purchaseOrderId }: EmailSupplierDialogProps) {
  const { data, isLoading, isError, error } = trpc.purchaseOrder.generateEmail.useQuery(
    { purchase_order_id: purchaseOrderId },
    { enabled: open }
  );

  function handleCopy() {
    if (!data) return;
    navigator.clipboard.writeText(data.body).then(
      () => toast.success("Email HTML copied to clipboard"),
      () => toast.error("Failed to copy to clipboard")
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
              <Mail className="h-5 w-5 text-cyan-400" />
            </div>
            <DialogTitle>Email Supplier</DialogTitle>
          </div>
          <DialogDescription className="pt-1">
            An automated template — review before sending. Copy the HTML or open it in your mail client.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Generating template...
          </div>
        ) : isError ? (
          <p className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-400">
            {error.message || "Failed to generate email template"}
          </p>
        ) : data ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[5rem_1fr] sm:items-center sm:gap-3">
              <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">To</span>
              <input
                readOnly
                value={data.to || "No email on file for this supplier"}
                className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 text-sm text-zinc-300 outline-none"
              />
              <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">Subject</span>
              <input
                readOnly
                value={data.subject}
                className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 text-sm text-zinc-300 outline-none"
              />
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-800">
              <iframe srcDoc={data.body} sandbox="" title="Email preview" className="h-80 w-full bg-white" />
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!data}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors duration-150 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="h-4 w-4" />
            Copy HTML
          </button>
          {data?.to ? (
            <a
              href={`mailto:${data.to}?subject=${encodeURIComponent(data.subject)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity duration-150 hover:opacity-90"
            >
              <Mail className="h-4 w-4" />
              Open in Mail Client
            </a>
          ) : (
            !isLoading &&
            !isError && (
              <span className="inline-flex items-center justify-center rounded-xl border border-zinc-800 px-4 py-2.5 text-sm text-zinc-500">
                No supplier email on file
              </span>
            )
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
