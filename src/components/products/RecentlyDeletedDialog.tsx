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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CopyableText } from "@/components/ui/copyable-text";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { useAuth } from "@/hooks/useAuth";

type AuditLog = RouterOutputs["product"]["getAuditLog"]["logs"][number];

// Mirrors PRODUCT_RESTORE_WINDOW_MS in server-v2's purgeExpiredProducts.ts —
// server-v2 is a separate deployable, so this can't be imported directly.
const RESTORE_WINDOW_MS = 24 * 60 * 60 * 1000;
const AUDIT_PAGE_SIZE = 20;

function formatDuration(ms: number) {
  const totalMinutes = Math.max(0, Math.round(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

function formatRelative(date: Date, now: number) {
  const elapsed = now - date.getTime();
  if (elapsed < RESTORE_WINDOW_MS) return `${formatDuration(elapsed)} ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function ActionBadge({ action }: { action: string }) {
  const isDeleted = action === "deleted";
  return (
    <span
      className={`inline-flex flex-shrink-0 items-center rounded-md px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ring-1 ring-inset ${
        isDeleted
          ? "bg-rose-500/10 text-rose-400 ring-rose-500/25"
          : "bg-cyan-500/10 text-cyan-400 ring-cyan-500/25"
      }`}
    >
      {isDeleted ? "Deleted" : "Restored"}
    </span>
  );
}

/**
 * Owns "Load more" pagination state for the Activity tab. Keyed by the
 * parent on the first page's leading entry id, so if page 1 grows a new
 * entry (a delete/restore anywhere invalidates it — including from
 * ProductRowActions.tsx, a different component instance), React remounts
 * this component and the pagination state resets cleanly instead of the
 * old "page 2" data landing at the wrong offset and duplicating a row.
 */
function ActivityLog({ firstPageLogs, now }: { firstPageLogs: AuditLog[]; now: number }) {
  const utils = trpc.useUtils();
  const [extraLogs, setExtraLogs] = useState<AuditLog[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastPageWasFull, setLastPageWasFull] = useState(true);

  const logs = [...firstPageLogs, ...extraLogs];
  const hasMore = extraLogs.length > 0 ? lastPageWasFull : firstPageLogs.length === AUDIT_PAGE_SIZE;

  async function handleLoadMore() {
    setIsLoadingMore(true);
    try {
      const page = await utils.client.product.getAuditLog.query({ limit: AUDIT_PAGE_SIZE, offset: logs.length });
      setExtraLogs((prev) => [...prev, ...page.logs]);
      setLastPageWasFull(page.logs.length === AUDIT_PAGE_SIZE);
    } finally {
      setIsLoadingMore(false);
    }
  }

  if (logs.length === 0) {
    return <p className="py-8 text-center text-sm text-zinc-500">No activity yet</p>;
  }

  return (
    <ul className="space-y-2 pb-1">
      {logs.map((log) => (
        <li key={log.id} className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{log.productName}</p>
              <p className="text-xs text-zinc-500">
                {log.productSku && (
                  <>
                    <CopyableText value={log.productSku} label="SKU" className="text-xs" />
                    {" · "}
                  </>
                )}
                by {log.userName} · {formatRelative(new Date(log.createdAt as unknown as string), now)}
              </p>
            </div>
            <ActionBadge action={log.action} />
          </div>
        </li>
      ))}
      {hasMore && (
        <li>
          <button
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/50 py-2 text-xs font-medium text-zinc-400 transition-colors duration-150 hover:bg-zinc-800 hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoadingMore ? "Loading..." : "Load more"}
          </button>
        </li>
      )}
    </ul>
  );
}

export function RecentlyDeletedDialog() {
  const { isElevated } = useAuth();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"restorable" | "activity">("restorable");
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const router = useRouter();
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.product.getDeleted.useQuery(undefined, { enabled: open });

  const { data: firstAuditPage, isLoading: isAuditLoading } = trpc.product.getAuditLog.useQuery(
    { limit: AUDIT_PAGE_SIZE, offset: 0 },
    { enabled: open && activeTab === "activity" }
  );

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setActiveTab("restorable");
    }
  }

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
      utils.product.getAuditLog.invalidate();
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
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

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as "restorable" | "activity")}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList className="flex-shrink-0">
            <TabsTrigger value="restorable">Restorable</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="restorable" className="mt-3 min-h-0 flex-1 overflow-y-auto">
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
                          {product.sku && (
                            <>
                              <CopyableText value={product.sku} label="SKU" className="text-xs" />
                              {" · "}
                            </>
                          )}
                          Deleted {formatDuration(elapsed)} ago · expires in {formatDuration(remaining)}
                        </p>
                        {product.deletedByName && (
                          <p className="text-xs text-zinc-600">by {product.deletedByName}</p>
                        )}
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
          </TabsContent>

          <TabsContent value="activity" className="mt-3 min-h-0 flex-1 overflow-y-auto">
            {isAuditLoading && !firstAuditPage ? (
              <p className="py-8 text-center text-sm text-zinc-500">Loading...</p>
            ) : (
              <ActivityLog
                key={firstAuditPage?.logs[0]?.id ?? "empty"}
                firstPageLogs={firstAuditPage?.logs ?? []}
                now={now}
              />
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
