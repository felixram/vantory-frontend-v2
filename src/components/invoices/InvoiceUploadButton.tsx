"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Upload, FileText } from "lucide-react";
import { useInvoiceUpload } from "@/hooks/useInvoiceUpload";
import { useLocations } from "@/hooks/useLocations";
import { useAuth } from "@/hooks/useAuth";
import { useSelectedLocation } from "@/hooks/useSelectedLocation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Combobox } from "@/components/products/Combobox";

interface InvoiceUploadButtonProps {
  /** When set, uploads are pre-linked to this PO (matched_purchase_order_id) and the location picker is skipped in favor of the PO's own destination. */
  purchaseOrderId?: string;
  defaultLocationId?: string | null;
}

/** Header "Upload Invoice" trigger + dialog, mirrors AddStockButton's split-out pattern in StockFilters.tsx. */
export function InvoiceUploadButton({ purchaseOrderId, defaultLocationId }: InvoiceUploadButtonProps) {
  const router = useRouter();
  const { isElevated } = useAuth();
  const { locations } = useLocations();
  const { upload, isUploading } = useInvoiceUpload();
  const { selectedLocationId } = useSelectedLocation();

  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [locationId, setLocationId] = useState("");
  const [isDragActive, setIsDragActive] = useState(false);

  // Confirming an invoice with no location fails outright unless it's
  // matched to an ORDERED PO (see confirmInvoice.ts's updateStockDirectly
  // fallback) — there's no tenant-wide default location to fall back on, so
  // this must be required whenever the picker is the only source of it.
  const needsLocation = isElevated && !purchaseOrderId;
  const canUpload = files.length > 0 && !isUploading && (!needsLocation || !!locationId);

  // Reset (and, on open, pre-fill Location from the sidebar's currently
  // selected location) on every open/close transition — react to it during
  // render rather than useEffect (forbidden by this repo's
  // react-hooks/set-state-in-effect lint rule) so a fresh open never shows a
  // stale value from useState's one-time initializer. Deliberately
  // selectedLocationId (the "Warehouse b" the user is actively working in),
  // not user.location_id — that's the uploader's static home location on
  // their User row, an unrelated field that's essentially arbitrary for
  // ADMIN, who works across locations via this same picker everywhere else
  // in the app (locations list, stock, invoices list default filter, etc).
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setLocationId(selectedLocationId ?? "");
    } else {
      setFiles([]);
    }
  }

  function handleOpenChange(next: boolean) {
    if (isUploading) return;
    setOpen(next);
  }

  // The browser's default behavior for an unhandled drop is to navigate away
  // and open the file, so dragover must call preventDefault() too, not just
  // drop, or the browser rejects the drop before it ever reaches us.
  function handleDragOver(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragActive(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragActive(false);
  }

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files.length > 0) {
      setFiles(Array.from(e.dataTransfer.files));
    }
  }

  async function handleUpload() {
    if (!canUpload) return;
    const ids = await upload(files, {
      location_id: (purchaseOrderId ? defaultLocationId : locationId) || null,
      purchase_order_id: purchaseOrderId || null,
    });
    if (ids && ids.length > 0) {
      toast.success(`${ids.length} invoice${ids.length > 1 ? "s" : ""} uploaded and processing`);
      handleOpenChange(false);
      router.push(`/invoices/${ids[0]}`);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={
          purchaseOrderId
            ? "flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
            : "flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-500 transition-colors hover:border-indigo-500/30 hover:bg-indigo-950/30 hover:text-indigo-400"
        }
        title="Upload invoice"
      >
        <Upload className="h-4 w-4" />
        {purchaseOrderId && "Attach Invoice"}
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{purchaseOrderId ? "Attach Invoice" : "Upload Invoice"}</DialogTitle>
            <DialogDescription>
              {purchaseOrderId
                ? "Upload a PDF or image to match against this purchase order"
                : "Upload PDF or image files to process"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <label
              onDragEnter={handleDragOver}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 transition-colors ${
                isDragActive
                  ? "border-indigo-500/60 bg-indigo-950/30"
                  : "border-zinc-700 bg-zinc-800/50 hover:border-indigo-500/40 hover:bg-indigo-950/20"
              }`}
            >
              <Upload className="h-8 w-8 text-zinc-500" />
              <span className="text-sm text-zinc-400">
                {files.length > 0 ? `${files.length} file${files.length > 1 ? "s" : ""} selected` : "Click to browse or drop files here"}
              </span>
              <span className="text-xs text-zinc-600">PDF, JPEG, PNG, WebP, HEIC (max 10MB)</span>
              <input
                type="file"
                className="hidden"
                accept=".pdf,image/*"
                multiple
                onChange={(e) => {
                  if (e.target.files) setFiles(Array.from(e.target.files));
                }}
              />
            </label>

            {files.length > 0 && (
              <div className="space-y-1">
                {files.map((file, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg bg-zinc-800/50 px-3 py-2 text-sm">
                    <FileText className="h-4 w-4 shrink-0 text-indigo-400" />
                    <span className="truncate text-zinc-300">{file.name}</span>
                    <span className="ml-auto shrink-0 text-xs text-zinc-600">{(file.size / 1024).toFixed(0)}KB</span>
                  </div>
                ))}
              </div>
            )}

            {needsLocation && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-400">
                  Location<span className="ml-0.5 text-rose-400">*</span>
                </label>
                <Combobox value={locationId} options={locations} onChange={setLocationId} placeholder="Select location" />
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={!canUpload}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-indigo-600 hover:to-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Processing...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload {files.length > 0 ? `${files.length} file${files.length > 1 ? "s" : ""}` : ""}
                </>
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
