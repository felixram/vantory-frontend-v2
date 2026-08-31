"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Mail, Loader2, RotateCcw, Save } from "lucide-react";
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

const PLACEHOLDERS = [
  "items",
  "po_number",
  "order_date",
  "deliver_to",
  "supplier_contact",
  "supplier_name",
  "sender_name",
  "org_name",
] as const;

function renderTemplate(tpl: string, values: Record<string, string>): string {
  return tpl
    .replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? "")
    // collapse gaps left by an empty placeholder (e.g. a PO with no location)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * `generateEmail` returns a reusable, {{placeholder}}-based body — the
 * supplier's saved template or the built-in default. The user edits the
 * template here; "Save for supplier" persists it (supplier.update) so it's
 * reused for that supplier next time. "Open in Mail Client" renders the
 * template with this PO's values and hands it to a mailto: link.
 */
export function EmailSupplierDialog({ open, onOpenChange, purchaseOrderId }: EmailSupplierDialogProps) {
  const utils = trpc.useUtils();
  const { data, isLoading, isError, error } = trpc.purchaseOrder.generateEmail.useQuery(
    { purchase_order_id: purchaseOrderId },
    { enabled: open }
  );

  const [subject, setSubject] = useState("");
  const [template, setTemplate] = useState("");

  // Re-seed when the underlying supplier's template changes (switching to a
  // PO for a different supplier). A background refetch of the same PO won't
  // clobber unsaved edits since supplier_id is unchanged.
  useEffect(() => {
    if (data) {
      setSubject(data.subject);
      setTemplate(data.template);
    }
  }, [data?.supplier_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const rendered = useMemo(
    () => (data ? renderTemplate(template, data.values) : ""),
    [template, data]
  );

  const saveMutation = trpc.supplier.update.useMutation({
    onSuccess: () => {
      toast.success(`Template saved for ${data?.supplier_name ?? "this supplier"}`);
      utils.purchaseOrder.generateEmail.invalidate();
      utils.supplier.getAll.invalidate();
    },
    onError: (err) => toast.error(err.message || "Failed to save template"),
  });

  function handleCopy() {
    navigator.clipboard.writeText(rendered).then(
      () => toast.success("Message copied to clipboard"),
      () => toast.error("Failed to copy to clipboard")
    );
  }

  const mailtoHref = data?.to
    ? `mailto:${encodeURIComponent(data.to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(rendered)}`
    : undefined;

  const isDirty = !!data && template.trim() !== data.template.trim();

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
            Edit the template, then open it in your mail client to send. Save it for this supplier
            to reuse next time.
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

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Template {data.isCustom && <span className="text-cyan-400/80">· custom</span>}
                </span>
                <button
                  type="button"
                  onClick={() => setTemplate(data.defaultTemplate)}
                  disabled={template.trim() === data.defaultTemplate.trim()}
                  className="inline-flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-zinc-300 disabled:opacity-40"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset to default
                </button>
              </div>
              <textarea
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                rows={11}
                spellCheck
                className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 font-mono text-sm leading-relaxed text-zinc-200 outline-none transition-colors focus:border-cyan-500/50"
              />
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                Placeholders (filled in when you send):{" "}
                {PLACEHOLDERS.map((p) => (
                  <code key={p} className="mx-0.5 rounded bg-zinc-800/70 px-1 py-0.5 text-zinc-400">{`{{${p}}}`}</code>
                ))}
              </p>
            </div>

            <div>
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-500">Preview</span>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 font-mono text-xs leading-relaxed text-zinc-400">
                {rendered}
              </pre>
            </div>
          </div>
        ) : null}

        <DialogFooter className="flex-wrap gap-2">
          {data && (
            <button
              type="button"
              onClick={() => saveMutation.mutate({ supplierId: data.supplier_id, email_template: template })}
              disabled={saveMutation.isPending || !isDirty}
              title="Save this template for the supplier"
              className="mr-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors duration-150 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save for supplier
            </button>
          )}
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
