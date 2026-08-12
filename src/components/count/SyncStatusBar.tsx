import { cn } from "@/lib/utils";
import { Check, Cloud, CloudOff, Loader2, AlertCircle } from "lucide-react";
import type { SyncStatus } from "@/hooks/useInventoryCount";

interface SyncStatusBarProps {
  status: SyncStatus;
  pendingCount: number;
  onRetry: () => void;
}

export function SyncStatusBar({ status, pendingCount, onRetry }: SyncStatusBarProps) {
  if (status === "idle" && pendingCount === 0) return null;

  return (
    <div
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3",
        "border-t backdrop-blur-xl",
        status === "syncing" && "border-cyan-500/20 bg-zinc-950/95",
        status === "saved" && "border-emerald-500/20 bg-zinc-950/95",
        status === "offline" && "border-amber-500/20 bg-zinc-950/95",
        status === "error" && "border-red-500/20 bg-zinc-950/95",
        status === "idle" && "border-zinc-800/60 bg-zinc-950/95",
      )}
    >
      <div className="flex items-center gap-2.5">
        {status === "syncing" && (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
            <span className="text-sm text-cyan-300">Syncing...</span>
          </>
        )}
        {status === "saved" && (
          <>
            <Check className="h-4 w-4 text-emerald-400" />
            <span className="text-sm text-emerald-300">All saved</span>
          </>
        )}
        {status === "offline" && (
          <>
            <CloudOff className="h-4 w-4 text-amber-400" />
            <span className="text-sm text-amber-300">
              Offline
              {pendingCount > 0 && <span className="ml-1 text-amber-500">— {pendingCount} unsaved</span>}
            </span>
          </>
        )}
        {status === "error" && (
          <>
            <AlertCircle className="h-4 w-4 text-red-400" />
            <span className="text-sm text-red-300">Sync error</span>
          </>
        )}
        {status === "idle" && pendingCount > 0 && (
          <>
            <Cloud className="h-4 w-4 text-zinc-500" />
            <span className="text-sm text-zinc-400">{pendingCount} unsaved changes</span>
          </>
        )}
      </div>

      {status === "error" && (
        <button
          onClick={onRetry}
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/20"
        >
          Retry
        </button>
      )}
    </div>
  );
}
