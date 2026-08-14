/**
 * Invoice Status Constants
 * Mirrors server-v2/src/types/invoice.ts
 */

export const INVOICE_STATUS = {
  PENDING: "PENDING",
  PROCESSING: "PROCESSING",
  EXTRACTED: "EXTRACTED",
  MATCHED: "MATCHED",
  REVIEW: "REVIEW",
  CONFIRMED: "CONFIRMED",
  APPLIED: "APPLIED",
  FAILED: "FAILED",
  REJECTED: "REJECTED",
} as const

export type InvoiceStatus = (typeof INVOICE_STATUS)[keyof typeof INVOICE_STATUS]

export const INVOICE_TERMINAL_STATES: InvoiceStatus[] = [
  INVOICE_STATUS.APPLIED,
  INVOICE_STATUS.REJECTED,
]

export const INVOICE_REVIEW_STATES: InvoiceStatus[] = [
  INVOICE_STATUS.REVIEW,
  INVOICE_STATUS.MATCHED,
]

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  [INVOICE_STATUS.PENDING]: "Pending",
  [INVOICE_STATUS.PROCESSING]: "Processing",
  [INVOICE_STATUS.EXTRACTED]: "Extracted",
  [INVOICE_STATUS.MATCHED]: "Matched",
  [INVOICE_STATUS.REVIEW]: "Review",
  [INVOICE_STATUS.CONFIRMED]: "Confirmed",
  [INVOICE_STATUS.APPLIED]: "Applied",
  [INVOICE_STATUS.FAILED]: "Failed",
  [INVOICE_STATUS.REJECTED]: "Rejected",
}

export const STATUS_STYLES: Record<InvoiceStatus, { bg: string; text: string; border: string; glow: string }> = {
  PENDING: {
    bg: "bg-slate-500/10",
    text: "text-slate-400",
    border: "border-slate-500/20",
    glow: "shadow-slate-500/5",
  },
  PROCESSING: {
    bg: "bg-blue-500/10",
    text: "text-blue-400",
    border: "border-blue-500/20",
    glow: "shadow-blue-500/10",
  },
  EXTRACTED: {
    bg: "bg-violet-500/10",
    text: "text-violet-400",
    border: "border-violet-500/20",
    glow: "shadow-violet-500/10",
  },
  MATCHED: {
    bg: "bg-indigo-500/10",
    text: "text-indigo-400",
    border: "border-indigo-500/20",
    glow: "shadow-indigo-500/10",
  },
  REVIEW: {
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    border: "border-amber-500/20",
    glow: "shadow-amber-500/10",
  },
  CONFIRMED: {
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    border: "border-emerald-500/20",
    glow: "shadow-emerald-500/10",
  },
  APPLIED: {
    bg: "bg-teal-500/10",
    text: "text-teal-400",
    border: "border-teal-500/20",
    glow: "shadow-teal-500/10",
  },
  FAILED: {
    bg: "bg-red-500/10",
    text: "text-red-400",
    border: "border-red-500/20",
    glow: "shadow-red-500/10",
  },
  REJECTED: {
    bg: "bg-zinc-500/10",
    text: "text-zinc-500",
    border: "border-zinc-500/20",
    glow: "shadow-zinc-500/5",
  },
}
