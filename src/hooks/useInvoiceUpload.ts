"use client";

import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

interface UploadOptions {
  location_id?: string | null;
  purchase_order_id?: string | null;
}

export function useInvoiceUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const utils = trpc.useUtils();

  async function upload(files: File[], options?: UploadOptions): Promise<string[] | null> {
    if (files.length === 0) return null;

    setIsUploading(true);
    try {
      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file);
      }
      if (options?.location_id) {
        formData.append("location_id", options.location_id);
      }
      if (options?.purchase_order_id) {
        formData.append("purchase_order_id", options.purchase_order_id);
      }

      // Derive the API base URL from the same env var the tRPC client uses (see src/lib/trpc.ts).
      const trpcUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002/trpc";
      const baseUrl = trpcUrl.replace(/\/trpc$/, "");

      const response = await fetch(`${baseUrl}/api/invoices/upload`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({ error: "Upload failed" }));
        throw new Error(data.error || `Upload failed (${response.status})`);
      }

      const data = await response.json();
      const invoiceIds = data.invoiceIds as string[];

      utils.invoice.getAll.invalidate();
      utils.invoice.getStats.invalidate();

      return invoiceIds;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      toast.error(message);
      return null;
    } finally {
      setIsUploading(false);
    }
  }

  return { upload, isUploading };
}
