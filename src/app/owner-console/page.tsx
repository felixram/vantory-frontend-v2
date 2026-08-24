"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Gauge } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

const DAY_OPTIONS = [7, 30, 90] as const;

// Must match server-v2/src/types/usage.ts's USAGE_EVENT_TYPE values —
// duplicated here (a plain string literal, not a cross-package runtime
// import) so this client bundle never pulls in server-v2's server-only
// source (drizzle/express/etc.) just for three constants.
const EVENT_LABEL: Record<string, string> = {
  AI_INVOICE_EXTRACTION: "AI extraction (tokens)",
  EMAIL_SENT: "Emails sent",
  FILE_STORAGE: "File storage",
};

function formatQuantity(eventType: string, quantity: number): string {
  if (eventType === "FILE_STORAGE") {
    if (quantity >= 1024 * 1024) return `${(quantity / (1024 * 1024)).toFixed(1)} MB`;
    if (quantity >= 1024) return `${(quantity / 1024).toFixed(1)} KB`;
    return `${quantity} B`;
  }
  return quantity.toLocaleString();
}

/**
 * Owner-console usage dashboard — cross-tenant, not per-tenant. Auth is a
 * bearer token in localStorage (see lib/trpc.ts's x-owner-token header),
 * completely separate from Clerk. The redirects below are UX only; the
 * real security boundary is ownerProcedure on the backend.
 */
export default function OwnerConsolePage() {
  const router = useRouter();
  const [days, setDays] = useState<(typeof DAY_OPTIONS)[number]>(30);
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  useEffect(() => {
    const token = window.localStorage.getItem("vantory_owner_token");
    if (!token) {
      router.replace("/owner-console/login");
      return;
    }
    setHasToken(true);
  }, [router]);

  const { data, isLoading, isError, error } = trpc.owner.usageSummary.useQuery(
    { days },
    { enabled: hasToken === true, retry: false }
  );

  useEffect(() => {
    if (isError && (error.data?.code === "FORBIDDEN" || error.data?.code === "UNAUTHORIZED")) {
      window.localStorage.removeItem("vantory_owner_token");
      router.replace("/owner-console/login");
    }
  }, [isError, error, router]);

  const byTenant = useMemo(() => {
    if (!data) return [];
    const map = new Map<string, { tenantId: string; tenantName: string; rows: typeof data.rows }>();
    for (const row of data.rows) {
      const existing = map.get(row.tenantId);
      if (existing) {
        existing.rows.push(row);
      } else {
        map.set(row.tenantId, { tenantId: row.tenantId, tenantName: row.tenantName, rows: [row] });
      }
    }
    return [...map.values()];
  }, [data]);

  function handleLogout() {
    window.localStorage.removeItem("vantory_owner_token");
    router.replace("/owner-console/login");
  }

  if (hasToken !== true) return null;

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
              <Gauge className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">Usage &amp; Cost</h1>
              <p className="text-sm text-zinc-500">Third-party usage across every tenant</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-zinc-800/50 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>

        <div className="mb-6 flex items-center gap-1.5 rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-1 w-fit">
          {DAY_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                days === d ? "bg-cyan-500 text-zinc-950" : "text-zinc-400 hover:text-white"
              )}
            >
              Last {d}d
            </button>
          ))}
        </div>

        {isLoading && <p className="text-sm text-zinc-500">Loading…</p>}

        {!isLoading && byTenant.length === 0 && (
          <p className="text-sm text-zinc-500">No usage recorded in this window.</p>
        )}

        <div className="space-y-4">
          {byTenant.map((tenant) => {
            const eventCount = tenant.rows.reduce((sum, r) => sum + r.eventCount, 0);
            return (
              <div key={tenant.tenantId} className="rounded-2xl border border-zinc-800/60 bg-zinc-900/30">
                <div className="flex items-center justify-between border-b border-zinc-800/60 px-5 py-3">
                  <h2 className="text-sm font-medium text-white">{tenant.tenantName}</h2>
                  <span className="text-xs text-zinc-500 tabular-nums">{eventCount.toLocaleString()} events</span>
                </div>
                <div className="divide-y divide-zinc-800/60">
                  {tenant.rows.map((row) => (
                    <div
                      key={row.eventType}
                      className="flex items-center justify-between px-5 py-2.5 text-sm"
                    >
                      <span className="text-zinc-400">{EVENT_LABEL[row.eventType] ?? row.eventType}</span>
                      <div className="flex items-center gap-4 tabular-nums">
                        <span className="text-zinc-500">{row.eventCount.toLocaleString()}×</span>
                        <span className="text-white">{formatQuantity(row.eventType, row.totalQuantity)}</span>
                        {row.totalCostEstimate !== null && (
                          <span className="text-emerald-400">${row.totalCostEstimate.toFixed(2)}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
