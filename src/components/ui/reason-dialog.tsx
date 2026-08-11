"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./dialog";
import { cn } from "@/lib/utils";

interface ReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Label on the confirm button, e.g. "Approve", "Reject", "Cancel Order". */
  actionLabel: string;
  destructive?: boolean;
  onConfirm: (reason: string) => void | Promise<void>;
  isLoading?: boolean;
  placeholder?: string;
  minLength?: number;
}

/**
 * Sibling to ConfirmDialog for actions that must be justified with a reason
 * (submit/approve/reject/cancel/unlock/etc.) — every PO workflow action that
 * writes a PurchaseOrderAudit row needs one of these, and no v2 primitive
 * captured free-text input before this.
 */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  actionLabel,
  destructive = false,
  onConfirm,
  isLoading = false,
  placeholder = "Explain why...",
  minLength = 3,
}: ReasonDialogProps) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const isValid = trimmed.length >= minLength;

  function handleOpenChange(next: boolean) {
    if (isLoading) return;
    if (!next) setReason("");
    onOpenChange(next);
  }

  async function handleConfirm() {
    if (!isValid) return;
    await onConfirm(trimmed);
    setReason("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <div
          className={cn(
            "absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent to-transparent",
            destructive ? "via-rose-500/50" : "via-cyan-500/50"
          )}
        />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br",
                destructive ? "from-rose-500/20 to-rose-600/10" : "from-cyan-500/20 to-cyan-600/10"
              )}
            >
              {destructive ? (
                <AlertTriangle className="h-5 w-5 text-rose-400" />
              ) : (
                <CheckCircle className="h-5 w-5 text-cyan-400" />
              )}
            </div>
            <DialogTitle>{title}</DialogTitle>
          </div>
          {description && <DialogDescription className="pt-1">{description}</DialogDescription>}
        </DialogHeader>

        <div className="space-y-2">
          <label htmlFor="reason-dialog-textarea" className="text-sm font-medium text-zinc-300">
            Reason
            {minLength > 0 && <span className="ml-0.5 text-rose-400">*</span>}
          </label>
          <textarea
            id="reason-dialog-textarea"
            autoFocus
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={placeholder}
            disabled={isLoading}
            className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            disabled={isLoading}
            className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading || !isValid}
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50",
              destructive
                ? "bg-gradient-to-r from-rose-500 to-rose-600 shadow-rose-500/20"
                : "bg-gradient-to-r from-cyan-500 to-cyan-600 shadow-cyan-500/20"
            )}
          >
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Processing...
              </>
            ) : (
              actionLabel
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
