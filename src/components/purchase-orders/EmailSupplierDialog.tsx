"use client";

import { useEffect, useState } from "react";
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
 * `generateEmail` returns a plain-text order request (items + where to ship
 * + a reference number — no pricing, supplier block, or internal status).
 * The user edits the subject/body here, then "Open in Mail Client" hands
 * everything to a `mailto:` link so their own mail app composes the message.
 */
export function EmailSupplierDialog({ open, onOpenChange, purchaseOrderId }: EmailSupplierDialogProps) {
  const { data, isLoading, isError, error } = trpc.purchaseOrder.generateEmail.useQuery(
    { purchase_order_id: purchaseOrderId },
    { enabled: open }
  );

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  // Seed the editable fields once the template loads. Keyed on the template
  // identity (order id) so reopening for a different PO re-seeds, but the
  // user's edits survive a background refetch of the same PO.
  useEffect(() => {
    if (data) {
      setSubject(data.subject);
      setBody(data.body);
    }
  }, [data?.metadata.order_id]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleCopy() {
    navigator.clipboard.writeText(body).then(
      () => toast.success("Message copied to clipboard"),
      () => toast.error("Failed to copy to clipboard")
    );
  }

  const mailtoHref = data?.to
    ? `mailto:${encodeURIComponent(data.to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : undefined;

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
            Review and tweak the message, then open it in your mail client to send.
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
                className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 text-sm text-zinc-400 outline-none"
              />
              <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">Subject</span>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 text-sm text-zinc-200 outline-none transition-colors focus:border-cyan-500/50"
              />
            </div>

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={14}
              spellCheck
              className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 font-mono text-sm leading-relaxed text-zinc-200 outline-none transition-colors focus:border-cyan-500/50"
            />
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
            Copy
          </button>
          {mailtoHref ? (
            <a
              href={mailtoHref}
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
