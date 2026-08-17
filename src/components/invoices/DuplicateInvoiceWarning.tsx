"use client";

import Link from "next/link";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { trpc } from "@/lib/trpc";

interface DuplicateInvoiceWarningProps {
  invoiceId: string;
  invoiceNumber: string | null;
}

/** Non-blocking nudge: warns when this supplier already has another invoice using the same number — could be an accidental re-scan, or a legitimate multi-part invoice (e.g. "Part 1"/"Part 2"), so this only informs and never blocks Confirm. */
export function DuplicateInvoiceWarning({ invoiceId, invoiceNumber }: DuplicateInvoiceWarningProps) {
  const { data } = trpc.invoice.checkDuplicates.useQuery({ invoiceId }, { enabled: !!invoiceNumber });
  const duplicates = data?.duplicates ?? [];

  if (duplicates.length === 0) return null;

  return (
    <div className="mb-6 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        <div>
          <h3 className="text-sm font-medium text-amber-400">Invoice #{invoiceNumber} seen before</h3>
          <p className="mt-1 text-sm text-zinc-400">
            This supplier already has {duplicates.length === 1 ? "another invoice" : `${duplicates.length} other invoices`} using this number. If
            this is a multi-part invoice (e.g. &quot;Part 1&quot;/&quot;Part 2&quot;), this is expected — otherwise check you&apos;re not
            re-scanning the same document.
          </p>
          <ul className="mt-3 space-y-1.5">
            {duplicates.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/invoices/${d.id}`}
                  className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300"
                >
                  {d.original_file_name || d.id.slice(0, 8)} — {d.status} — {new Date(d.createdAt).toLocaleDateString()}
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
