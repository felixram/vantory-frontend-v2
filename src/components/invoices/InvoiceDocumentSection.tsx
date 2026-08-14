"use client";

import { useState } from "react";
import { FileText, ChevronUp, ChevronDown } from "lucide-react";
import { InvoiceViewer } from "./InvoiceViewer";

interface InvoiceDocumentSectionProps {
  url?: string;
  filename?: string | null;
  contentType?: string | null;
}

/** Collapsible wrapper around InvoiceViewer — owns the expand/collapse toggle so the detail page itself can stay a server component. */
export function InvoiceDocumentSection({ url, filename, contentType }: InvoiceDocumentSectionProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="mb-6 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: "150ms", animationFillMode: "both" }}>
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-2 rounded-xl border border-indigo-900/20 bg-zinc-900/80 px-4 py-3 text-left transition-colors hover:bg-zinc-800/80"
      >
        <FileText className="h-4 w-4 text-zinc-500" />
        <span className="text-sm font-medium text-zinc-400">Document</span>
        <span className="text-xs text-zinc-600">{filename}</span>
        <div className="ml-auto flex items-center gap-1 text-xs text-zinc-500">
          {expanded ? (
            <>
              <span>Collapse</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>Expand</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </div>
      </button>
      {expanded && (
        <InvoiceViewer className="mt-3" url={url} filename={filename ?? undefined} contentType={contentType} isLoading={!url} maxHeight="300px" />
      )}
    </div>
  );
}
