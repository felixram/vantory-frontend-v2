"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/useAuth";

interface DeleteOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantName: string;
}

/**
 * One-off "type the org name to confirm" gate — neither ConfirmDialog
 * (yes/no) nor ReasonDialog (free text) fit this, and there's nowhere else
 * in the app destructive enough to warrant a shared exact-match variant.
 */
export function DeleteOrganizationDialog({ open, onOpenChange, tenantName }: DeleteOrganizationDialogProps) {
  const [confirmName, setConfirmName] = useState("");
  const router = useRouter();
  const utils = trpc.useUtils();
  const { logout } = useAuth();

  const nameMatches =
    confirmName.trim().toLowerCase() === tenantName.trim().toLowerCase() && confirmName.trim().length > 0;

  const deleteMutation = trpc.tenant.delete.useMutation({
    onSuccess: async () => {
      toast.success("Organization has been deleted.");
      await utils.invalidate();
      await logout();
      router.push("/sign-in");
    },
    onError: (error) => toast.error(error.message || "Failed to delete organization"),
  });

  function handleOpenChange(next: boolean) {
    if (deleteMutation.isPending) return;
    if (!next) setConfirmName("");
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-rose-500/50 to-transparent" />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-rose-600/10">
              <AlertTriangle className="h-5 w-5 text-rose-400" />
            </div>
            <DialogTitle>Delete Organization</DialogTitle>
          </div>
          <DialogDescription className="pt-1">
            This will permanently delete <span className="font-medium text-zinc-300">{tenantName}</span> and remove
            access for all team members. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label htmlFor="delete-org-confirm" className="text-sm font-medium text-zinc-300">
            Type <span className="text-white">{tenantName}</span> to confirm
          </label>
          <input
            id="delete-org-confirm"
            autoFocus
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
            placeholder={tenantName}
            disabled={deleteMutation.isPending}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors duration-150 focus:border-rose-500/50 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            disabled={deleteMutation.isPending}
            className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate({ confirmationName: confirmName.trim() })}
            disabled={!nameMatches || deleteMutation.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-rose-500/20 transition-opacity duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleteMutation.isPending ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Deleting...
              </>
            ) : (
              "Delete Organization"
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
