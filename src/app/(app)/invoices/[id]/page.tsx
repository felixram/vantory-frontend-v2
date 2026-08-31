import { redirect, notFound } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { Building2, ClipboardList, AlertCircle, Mail, Calendar, User, FileText, ExternalLink, MapPin, Hash } from "lucide-react";
import Link from "next/link";
import { createServerTrpc } from "@/lib/trpc-server";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { InvoiceStatusBadge } from "@/components/invoices/InvoiceStatusBadge";
import { InvoiceDocumentSection } from "@/components/invoices/InvoiceDocumentSection";
import { InvoiceItemsTable } from "@/components/invoices/InvoiceItemsTable";
import { InvoiceMatchEditor } from "@/components/invoices/InvoiceMatchEditor";
import { InvoiceActions } from "@/components/invoices/InvoiceActions";
import { InvoiceManualEntryForm } from "@/components/invoices/InvoiceManualEntryForm";
import { DuplicateInvoiceWarning } from "@/components/invoices/DuplicateInvoiceWarning";
import { InvoiceStatusPoller } from "@/components/invoices/InvoiceStatusPoller";
import { INVOICE_REVIEW_STATES } from "@/lib/constants/invoiceStatus";
import { cn } from "@/lib/utils";

interface InvoiceDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function InvoiceDetailPage({ params }: InvoiceDetailPageProps) {
  const { id } = await params;
  const trpc = createServerTrpc();

  let invoice;
  let fileData;
  let currentUser;
  try {
    [invoice, fileData, currentUser] = await Promise.all([
      trpc.invoice.getById.query({ id }),
      trpc.invoice.getFileUrl.query({ invoiceId: id }).catch(() => null),
      trpc.auth.current.query(),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  const isElevated = currentUser.role === "ADMIN" || currentUser.role === "MANAGER";
  const isEditable = isElevated && INVOICE_REVIEW_STATES.includes(invoice.status as (typeof INVOICE_REVIEW_STATES)[number]);

  return (
    <div className="min-h-screen bg-zinc-950 p-4 lg:p-6">
      <InvoiceStatusPoller invoiceId={invoice.id} status={invoice.status} />
      <div className="mx-auto max-w-[1600px]">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center gap-3">
            <DetailBackButton fallbackHref="/invoices" />
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-semibold text-white">Invoice Review</h1>
                <InvoiceStatusBadge status={invoice.status} />
              </div>
              <p className="mt-0.5 text-sm text-zinc-500">
                {invoice.from_name || invoice.from_email || "Unknown sender"}
                {invoice.received_at && <> &middot; Received {new Date(invoice.received_at).toLocaleDateString()}</>}
              </p>
            </div>
          </div>
        </div>

        <DuplicateInvoiceWarning invoiceId={invoice.id} invoiceNumber={invoice.invoice_number} />

        {isElevated && (
          <div className="mb-6 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: "50ms", animationFillMode: "both" }}>
            <InvoiceActions invoiceId={invoice.id} status={invoice.status} />
          </div>
        )}

        {/* Metadata cards row */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: "100ms", animationFillMode: "both" }}>
          {/* Sender info */}
          <div className="rounded-2xl border border-indigo-900/20 bg-zinc-900/80 p-5">
            <h3 className="mb-3 text-sm font-medium text-zinc-400">Sender Information</h3>
            <div className="space-y-2">
              {invoice.from_name && (
                <div className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-zinc-600" />
                  <span className="text-sm text-zinc-300">{invoice.from_name}</span>
                </div>
              )}
              {invoice.from_email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-zinc-600" />
                  <span className="text-sm text-zinc-300">{invoice.from_email}</span>
                </div>
              )}
              {invoice.subject && (
                <div className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-zinc-600" />
                  <span className="truncate text-sm text-zinc-400">{invoice.subject}</span>
                </div>
              )}
              {invoice.invoice_number && (
                <div className="flex items-center gap-2">
                  <Hash className="h-3.5 w-3.5 text-zinc-600" />
                  <span className="text-sm text-zinc-400">Invoice #{invoice.invoice_number}</span>
                </div>
              )}
              {invoice.received_at && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-zinc-600" />
                  <span className="text-sm text-zinc-400">{new Date(invoice.received_at).toLocaleString()}</span>
                </div>
              )}
              {invoice.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-zinc-600" />
                  <span className="text-sm text-indigo-300">{invoice.location.name}</span>
                </div>
              )}
            </div>
          </div>

          {isEditable ? (
            <InvoiceMatchEditor
              invoiceId={invoice.id}
              matchedSupplierId={invoice.matched_supplier_id}
              matchedPurchaseOrderId={invoice.matched_purchase_order_id}
              matchedPurchaseOrderNumber={invoice.matchedPurchaseOrder?.po_number ?? null}
            />
          ) : (
            <>
              {/* Matched Supplier */}
              <div className={cn("rounded-2xl border p-5", invoice.matchedSupplier ? "border-indigo-900/20 bg-zinc-900/80" : "border-amber-500/20 bg-amber-500/5")}>
                <div className="flex items-center gap-2">
                  <Building2 className={cn("h-4 w-4", invoice.matchedSupplier ? "text-indigo-400" : "text-amber-400")} />
                  <h3 className="text-sm font-medium text-zinc-400">Matched Supplier</h3>
                </div>
                {invoice.matchedSupplier ? (
                  <p className="mt-2 text-sm text-zinc-300">{invoice.matchedSupplier.name}</p>
                ) : (
                  <p className="mt-2 text-sm text-amber-400">No supplier matched</p>
                )}
              </div>

              {/* Matched PO */}
              <div className={cn("rounded-2xl border p-5", invoice.matchedPurchaseOrder ? "border-indigo-900/20 bg-zinc-900/80" : "border-amber-500/20 bg-amber-500/5")}>
                <div className="flex items-center gap-2">
                  <ClipboardList className={cn("h-4 w-4", invoice.matchedPurchaseOrder ? "text-indigo-400" : "text-amber-400")} />
                  <h3 className="text-sm font-medium text-zinc-400">Matched Purchase Order</h3>
                </div>
                {invoice.matchedPurchaseOrder ? (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-sm text-zinc-300">
                      PO #{invoice.matchedPurchaseOrder.po_number || invoice.matchedPurchaseOrder.id.slice(0, 8)}
                    </span>
                    <Link href={`/purchase-orders/${invoice.matchedPurchaseOrder.id}`} className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
                      <ExternalLink className="h-3 w-3" />
                      View PO
                    </Link>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-amber-400">No purchase order matched</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Document Viewer */}
        <InvoiceDocumentSection url={fileData?.url} filename={fileData?.filename ?? invoice.original_file_name} contentType={fileData?.contentType ?? invoice.original_file_type} />

        {/* Items Table */}
        <div className="overflow-hidden rounded-2xl border border-indigo-900/20 bg-zinc-900/80 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: "200ms", animationFillMode: "both" }}>
          <div className="border-b border-indigo-900/20 px-5 py-3">
            <h3 className="text-sm font-medium text-zinc-400">
              Invoice Items
              {invoice.items && <span className="ml-2 text-zinc-600">({invoice.items.length})</span>}
            </h3>
          </div>
          <InvoiceItemsTable
            items={invoice.items || []}
            currency={invoice.currency}
            invoiceSubtotal={invoice.subtotal}
            invoiceTaxAmount={invoice.tax_amount}
            invoiceTotal={invoice.total}
            isEditable={isEditable}
            status={invoice.status}
          />
        </div>

        {/* Review info */}
        {invoice.reviewed_by && invoice.reviewedByUser && (
          <div className="mt-6 rounded-2xl border border-indigo-900/20 bg-zinc-900/80 p-5">
            <h3 className="mb-3 text-sm font-medium text-zinc-400">Review Information</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-zinc-600" />
                <span className="text-sm text-zinc-300">Reviewed by {invoice.reviewedByUser.name || invoice.reviewedByUser.email}</span>
              </div>
              {invoice.reviewed_at && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-zinc-600" />
                  <span className="text-sm text-zinc-400">{new Date(invoice.reviewed_at).toLocaleString()}</span>
                </div>
              )}
              {invoice.review_notes && <p className="mt-2 rounded-lg bg-zinc-800/50 p-3 text-sm text-zinc-400">{invoice.review_notes}</p>}
            </div>
          </div>
        )}

        {/* FAILED status — error detail + manual-entry fallback */}
        {invoice.status === "FAILED" && (
          <div className="mt-6 space-y-4">
            {invoice.processing_error && (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                  <div>
                    <h3 className="text-sm font-medium text-red-400">Processing Error</h3>
                    <p className="mt-1 text-sm text-zinc-400">{invoice.processing_error}</p>
                    {invoice.retry_count > 0 && (
                      <p className="mt-2 text-xs text-zinc-500">
                        Retried {invoice.retry_count} time{invoice.retry_count === 1 ? "" : "s"}.
                        {invoice.retry_count >= 3 && " Extraction isn't succeeding — enter the invoice manually below."}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
            {isElevated && (
              <InvoiceManualEntryForm invoiceId={invoice.id} defaultOpen={invoice.retry_count >= 3} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
