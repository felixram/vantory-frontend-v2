"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RotateCcw, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/useAuth";

// Mirrors PRODUCT_RESTORE_WINDOW_MS in server-v2's purgeExpiredProducts.ts —
// server-v2 is a separate deployable, so this can't be imported directly.
const RESTORE_WINDOW_MS = 24 * 60 * 60 * 1000;

function formatDuration(ms: number) {
  const totalMinutes = Math.max(0, Math.round(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function RecentlyDeletedDialog() {
  const { isElevated } = useAuth();
  const [open, setOpen] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const router = useRouter();

  const { data, isLoading } = trpc.product.getDeleted.useQuery(undefined, { enabled: open });
  const utils = trpc.useUtils();

  // Date.now() is impure, so it's captured via a lazy initializer (allowed,
  // runs once) instead of being called directly during render; the interval
  // keeps it fresh while the dialog is open.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!open) return;
    const interval = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(interval);
  }, [open]);

  const restoreMutation = trpc.product.restore.useMutation({
    onSuccess: () => {
      toast.success("Product restored");
      utils.product.getDeleted.invalidate();
      router.refresh();
      setRestoringId(null);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to restore product");
      setRestoringId(null);
    },
  });

  function handleRestore(productId: string) {
    setRestoringId(productId);
    restoreMutation.mutate({ productId });
  }

  if (!isElevated) return null;

  const products = data?.products ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="flex flex-shrink-0 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white">
          <RotateCcw className="h-4 w-4" />
          <span className="hidden sm:inline">Recently Deleted</span>
        </button>
      </DialogTrigger>

      <DialogContent className="flex max-w-lg flex-col overflow-hidden">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-zinc-500/50 to-transparent" />

        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800">
              <Trash2 className="h-5 w-5 text-zinc-400" />
            </div>
            <div>
              <DialogTitle>Recently Deleted</DialogTitle>
              <DialogDescription>Products can be restored within 24 hours of deletion</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-zinc-500">Loading...</p>
          ) : products.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">Nothing here right now</p>
          ) : (
            <ul className="space-y-2 pb-1">
              {products.map((product) => {
                const deletedAt = new Date(product.deletedAt as unknown as string);
                const elapsed = now - deletedAt.getTime();
                const remaining = RESTORE_WINDOW_MS - elapsed;

                return (
                  <li
                    key={product.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{product.name}</p>
                      <p className="text-xs text-zinc-500">
                        {product.sku ? `${product.sku} · ` : ""}
                        Deleted {formatDuration(elapsed)} ago · expires in {formatDuration(remaining)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRestore(product.id)}
                      disabled={restoringId === product.id}
                      className="flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors duration-150 hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {restoringId === product.id ? "Restoring..." : "Restore"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
