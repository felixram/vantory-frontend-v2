"use client";

import { useState } from "react";
import { History } from "lucide-react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { trpc, type RouterOutputs } from "@/lib/trpc";

type AuditLog = RouterOutputs["user"]["getAuditLog"]["logs"][number];

const AUDIT_PAGE_SIZE = 20;

function formatTimestamp(date: Date) {
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Owns "Load more" pagination state, same approach as the Activity tab in
 * e.g. categories/RecentlyDeletedDialog.tsx — keyed by the first page's
 * leading entry id so a fresh deletion elsewhere resets pagination cleanly
 * instead of landing page 2 at the wrong offset.
 */
function AuditLogList({ firstPageLogs }: { firstPageLogs: AuditLog[] }) {
  const utils = trpc.useUtils();
  const [extraLogs, setExtraLogs] = useState<AuditLog[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastPageWasFull, setLastPageWasFull] = useState(true);

  const logs = [...firstPageLogs, ...extraLogs];
  const hasMore = extraLogs.length > 0 ? lastPageWasFull : firstPageLogs.length === AUDIT_PAGE_SIZE;

  async function handleLoadMore() {
    setIsLoadingMore(true);
    try {
      const page = await utils.client.user.getAuditLog.query({ limit: AUDIT_PAGE_SIZE, offset: logs.length });
      setExtraLogs((prev) => [...prev, ...page.logs]);
      setLastPageWasFull(page.logs.length === AUDIT_PAGE_SIZE);
    } finally {
      setIsLoadingMore(false);
    }
  }

  if (logs.length === 0) {
    return <p className="py-8 text-center text-sm text-zinc-500">No deletions yet</p>;
  }

  return (
    <ul className="space-y-2 pb-1">
      {logs.map((log) => (
        <li key={log.id} className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{log.targetName}</p>
              <p className="truncate text-xs text-zinc-500">{log.targetEmail}</p>
            </div>
            <p className="flex-shrink-0 text-xs text-zinc-500">
              {formatTimestamp(new Date(log.createdAt as unknown as string))}
            </p>
          </div>
          <p className="mt-2 text-sm text-zinc-300">{log.reason}</p>
          <p className="mt-1 text-xs text-zinc-600">by {log.actorName}</p>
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

export function UserAuditLogDialog() {
  const [open, setOpen] = useState(false);

  const { data: firstPage, isLoading } = trpc.user.getAuditLog.useQuery(
    { limit: AUDIT_PAGE_SIZE, offset: 0 },
    { enabled: open }
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="flex flex-shrink-0 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white">
          <History className="h-4 w-4" />
          <span className="hidden sm:inline">Deletion History</span>
        </button>
      </DialogTrigger>

      <DialogContent className="flex max-w-lg flex-col overflow-hidden">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-zinc-500/50 to-transparent" />

        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800">
              <History className="h-5 w-5 text-zinc-400" />
            </div>
            <div>
              <DialogTitle>Deletion History</DialogTitle>
              <DialogDescription>Permanently deleted users and the reason given</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
          {isLoading && !firstPage ? (
            <p className="py-8 text-center text-sm text-zinc-500">Loading...</p>
          ) : (
            <AuditLogList key={firstPage?.logs[0]?.id ?? "empty"} firstPageLogs={firstPage?.logs ?? []} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
