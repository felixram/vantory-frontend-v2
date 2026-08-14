"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { INVOICE_STATUS } from "@/lib/constants/invoiceStatus";

const POLLING_STATES: string[] = [INVOICE_STATUS.PENDING, INVOICE_STATUS.PROCESSING, INVOICE_STATUS.EXTRACTED];
const POLL_INTERVAL_MS = 4000;

/**
 * No-UI poller for the invoice detail page. Extraction runs fire-and-forget
 * on the server after upload/retry, so a viewer sitting on PENDING/
 * PROCESSING/EXTRACTED would otherwise never see it move to REVIEW without
 * a manual refresh. Polls via router.refresh() (re-runs the server
 * component, same mechanism every mutation on this page already uses) and
 * toasts once when it observes the status actually change.
 */
export function InvoiceStatusPoller({ status }: { status: string }) {
  const router = useRouter();
  const previousStatus = useRef(status);

  useEffect(() => {
    if (previousStatus.current !== status) {
      if (status === INVOICE_STATUS.REVIEW || status === INVOICE_STATUS.MATCHED) {
        toast.success("Extraction complete — ready for review");
      } else if (status === INVOICE_STATUS.FAILED) {
        toast.error("Invoice processing failed");
      }
      previousStatus.current = status;
    }
  }, [status]);

  useEffect(() => {
    if (!POLLING_STATES.includes(status)) return;
    const interval = setInterval(() => router.refresh(), POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [status, router]);

  return null;
}
