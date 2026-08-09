"use client";

import { AlertTriangle, CheckCircle, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./dialog";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
  isLoading?: boolean;
  confirmText?: string;
  cancelText?: string;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title = "Are you sure?",
  description = "This action cannot be undone.",
  destructive = false,
  onConfirm,
  isLoading = false,
  confirmText,
  cancelText = "Cancel",
}: ConfirmDialogProps) {
  const buttonText = confirmText || (destructive ? "Delete" : "Confirm");

  async function handleConfirm() {
    await onConfirm();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isLoading && onOpenChange(next)}>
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
        </DialogHeader>

        <div
          className={cn(
            "rounded-xl border p-4",
            destructive ? "border-rose-500/20 bg-rose-500/5" : "border-cyan-500/20 bg-cyan-500/5"
          )}
        >
          <DialogDescription className="text-zinc-300">{description}</DialogDescription>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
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
                {destructive ? "Deleting..." : "Processing..."}
              </>
            ) : (
              <>
                {destructive && <Trash2 className="h-4 w-4" />}
                {buttonText}
              </>
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
