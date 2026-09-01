import Link from "next/link";
import { Receipt, Calendar, Building2, FileText, MapPin, Sparkles } from "lucide-react";
import { InvoiceStatusBadge } from "./InvoiceStatusBadge";
import { cn } from "@/lib/utils";

function LatestBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-300 ring-1 ring-inset ring-cyan-500/30">
      <Sparkles className="h-2.5 w-2.5" />
      Latest
    </span>
  );
}

export interface InvoiceListItem {
  id: string;
  from_email: string | null;
  from_name: string | null;
  original_file_name: string | null;
  extraction_confidence: number | null;
  status: string;
  received_at: string | Date | null;
  createdAt: string | Date;
  location_name: string | null;
  invoice_number: string | null;
}

function confidenceStyle(confidence: number) {
  if (confidence >= 80) return "bg-emerald-500/10 text-emerald-400";
  if (confidence >= 50) return "bg-amber-500/10 text-amber-400";
  return "bg-red-500/10 text-red-400";
}

function InvoiceRow({ invoice, isLatest }: { invoice: InvoiceListItem; isLatest?: boolean }) {
  const confidence = invoice.extraction_confidence != null ? Math.round(Number(invoice.extraction_confidence) * 100) : null;
  const receivedDate = new Date(invoice.received_at || invoice.createdAt);

  return (
    <Link
      href={`/invoices/${invoice.id}`}
      className={cn(
        "group block border-b border-indigo-900/20 px-4 py-4 transition-all duration-200 hover:bg-indigo-950/20",
        isLatest && "border-l-2 border-l-cyan-400/70 bg-cyan-500/[0.04]"
      )}
    >
      {/* Desktop: table grid */}
      <div className="hidden lg:grid flex-1 gap-4" style={{ gridTemplateColumns: "1fr 4fr 3fr 1fr 2fr 1fr" }}>
        {/* Date */}
        <div className="flex items-center justify-center gap-2">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-600/10 ring-1 ring-indigo-500/30 transition-all duration-300 group-hover:ring-indigo-500/50">
            <Receipt className="h-5 w-5 text-indigo-400 transition-transform duration-300 group-hover:scale-110" />
          </div>
          <div className="min-w-0">
            <span className="block text-sm text-zinc-300">
              {receivedDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
            <span className="block text-[11px] text-zinc-600">
              {receivedDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        </div>

        {/* Sender/Supplier */}
        <div className="flex items-center justify-center gap-2 min-w-0">
          <Building2 className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
          <div className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm text-zinc-400">{invoice.from_name || invoice.from_email || "Unknown sender"}</span>
              {isLatest && <LatestBadge />}
            </span>
            {invoice.invoice_number && (
              <span className="block truncate text-[11px] text-zinc-600">Invoice #{invoice.invoice_number}</span>
            )}
            {invoice.location_name && (
              <span className="flex items-center gap-1 text-[11px] text-zinc-600">
                <MapPin className="h-2.5 w-2.5" />
                {invoice.location_name}
              </span>
            )}
          </div>
        </div>

        {/* File name */}
        <div className="flex items-center justify-center gap-2 min-w-0">
          <FileText className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
          <span className="truncate text-sm text-zinc-500">{invoice.original_file_name || "No file"}</span>
        </div>

        {/* Confidence */}
        <div className="flex items-center justify-center">
          {confidence != null ? (
            <span className={cn("inline-flex items-center justify-center h-6 min-w-[2.5rem] px-1.5 rounded-md text-xs font-medium", confidenceStyle(confidence))}>
              {confidence}%
            </span>
          ) : (
            <span className="text-xs text-zinc-600">—</span>
          )}
        </div>

        {/* Status Badge */}
        <div className="flex items-center justify-center">
          <InvoiceStatusBadge status={invoice.status} />
        </div>

        {/* Created date */}
        <div className="flex items-center justify-center gap-1.5 text-zinc-500">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          <span className="text-xs">{new Date(invoice.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
        </div>
      </div>

      {/* Mobile: card layout */}
      <div className="flex items-start gap-3 lg:hidden">
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-600/10 ring-1 ring-indigo-500/30">
          <Receipt className="h-5 w-5 text-indigo-400" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium text-zinc-300">
                <span className="truncate">{invoice.from_name || invoice.from_email || "Unknown sender"}</span>
                {isLatest && <LatestBadge />}
              </p>
              {invoice.invoice_number && (
                <span className="block truncate text-[11px] text-zinc-600 mt-0.5">Invoice #{invoice.invoice_number}</span>
              )}
              {invoice.location_name && (
                <span className="flex items-center gap-1 text-[11px] text-zinc-600 mt-0.5">
                  <MapPin className="h-2.5 w-2.5" />
                  {invoice.location_name}
                </span>
              )}
            </div>
            <InvoiceStatusBadge status={invoice.status} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {receivedDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
            {confidence != null && (
              <span className={cn("inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium", confidenceStyle(confidence))}>{confidence}%</span>
            )}
            {invoice.original_file_name && (
              <span className="flex items-center gap-1 truncate max-w-[150px]">
                <FileText className="h-3 w-3 shrink-0" />
                <span className="truncate">{invoice.original_file_name}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export function InvoicesTable({
  invoices,
  latestInvoiceId,
}: {
  invoices: InvoiceListItem[];
  latestInvoiceId?: string | null;
}) {
  return (
    <div className="relative">
      {/* Table Header (desktop only) */}
      <div
        className="hidden lg:grid gap-4 border-b border-indigo-900/20 bg-indigo-950/20 px-4 py-3 text-xs font-medium uppercase tracking-wider text-zinc-500"
        style={{ gridTemplateColumns: "1fr 4fr 3fr 1fr 2fr 1fr" }}
      >
        <div className="text-center">Received</div>
        <div className="text-center">Sender</div>
        <div className="text-center">File</div>
        <div className="text-center">Confidence</div>
        <div className="text-center">Status</div>
        <div className="text-center">Created</div>
      </div>

      <div className="divide-y divide-indigo-900/20">
        {invoices.map((invoice) => (
          <InvoiceRow key={invoice.id} invoice={invoice} isLatest={invoice.id === latestInvoiceId} />
        ))}
      </div>
    </div>
  );
}

export function InvoicesEmptyState({ hasLocationFilter }: { hasLocationFilter: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="relative">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-600/10 ring-1 ring-indigo-500/30">
          <Receipt className="h-10 w-10 text-indigo-400" />
        </div>
        <div className="absolute -bottom-2 -right-2 h-16 w-16 rounded-xl border border-indigo-500/20 bg-zinc-900/50" style={{ zIndex: -1 }} />
        <div className="absolute -bottom-4 -right-4 h-12 w-12 rounded-xl border border-indigo-500/10 bg-zinc-900/30" style={{ zIndex: -2 }} />
      </div>
      <h3 className="mt-8 text-lg font-medium text-white">No invoices yet</h3>
      <p className="mt-2 max-w-sm text-center text-sm text-zinc-500">
        {hasLocationFilter ? "No invoices found for this location" : "Invoices will appear here when received via email"}
      </p>
    </div>
  );
}
