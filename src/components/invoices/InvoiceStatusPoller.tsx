"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { INVOICE_STATUS } from "@/lib/constants/invoiceStatus";

const POLLING_STATES: string[] = [INVOICE_STATUS.PENDING, INVOICE_STATUS.PROCESSING, INVOICE_STATUS.EXTRACTED];
const POLL_INTERVAL_MS = 4000;

/**
 * No-UI poller for the invoice detail page. Extraction runs fire-and-forget
 * on the server after upload/retry, so a viewer sitting on PENDING/
 * PROCESSING/EXTRACTED would otherwise never see it move to REVIEW without
 * a manual refresh.
 *
 * Polls via a client-side tRPC query (not router.refresh() on a plain
 * setInterval, the previous approach) and calls router.refresh() at most
 * once, only when the fetched status has actually moved — repeatedly
 * calling router.refresh() every tick was observed to make router.back()
 * unresponsive (sometimes for several clicks) while the poll was still
 * running, apparently from the Client Cache invalidation each refresh
 * triggers colliding with the browser's popstate handling. A single
 * refresh once real work has landed avoids that window almost entirely.
 */
export function InvoiceStatusPoller({ invoiceId, status }: { invoiceId: string; status: string }) {
  const router = useRouter();
  const previousStatus = useRef(status);
  const isPolling = POLLING_STATES.includes(status);

  const { data } = trpc.invoice.getById.useQuery(
    { id: invoiceId },
    { enabled: isPolling, refetchInterval: isPolling ? POLL_INTERVAL_MS : false }
  );

  useEffect(() => {
    if (!data || data.status === previousStatus.current) return;
    previousStatus.current = data.status;

    if (data.status === INVOICE_STATUS.REVIEW || data.status === INVOICE_STATUS.MATCHED) {
      toast.success("Extraction complete — ready for review");
    } else if (data.status === INVOICE_STATUS.FAILED) {
      toast.error("Invoice processing failed");
    }
    router.refresh();
  }, [data, router]);

  return null;
}
