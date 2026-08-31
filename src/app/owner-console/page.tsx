"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Gauge, AlertTriangle } from "lucide-react";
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

// The AI-reliability panel below reports these separately — keep them out
// of the raw token/email/storage usage list.
const RELIABILITY_EVENT_TYPES = new Set([
  "AI_INVOICE_EXTRACTION_OK",
  "AI_INVOICE_EXTRACTION_FAILED",
]);

const ERROR_TYPE_LABEL: Record<string, string> = {
  RATE_LIMIT: "Rate limited",
  UNAVAILABLE: "Unavailable",
  EMPTY_RESPONSE: "Empty response",
  PARSE_ERROR: "Parse error",
  OTHER: "Other",
};

function failureRateColor(rate: number): string {
  if (rate >= 0.1) return "text-red-400";
  if (rate >= 0.02) return "text-amber-400";
  return "text-emerald-400";
}

function formatPct(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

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

  const { data: reliability, isLoading: reliabilityLoading } =
    trpc.owner.aiReliability.useQuery(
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
      // Reported in the AI-reliability panel instead.
      if (RELIABILITY_EVENT_TYPES.has(row.eventType)) continue;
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

        {/* AI extraction reliability */}
        <div className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <AlertTriangle className="h-4 w-4 text-cyan-400" />
            AI extraction reliability
          </h2>

          {reliabilityLoading && <p className="text-sm text-zinc-500">Loading…</p>}

          {reliability && (
            <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/30">
              <div className="flex flex-wrap items-end gap-x-10 gap-y-3 border-b border-zinc-800/60 px-5 py-4">
                <div>
                  <p className="text-xs text-zinc-500">Failure rate</p>
                  <p className={cn("text-2xl font-semibold tabular-nums", failureRateColor(reliability.overall.failureRate))}>
                    {formatPct(reliability.overall.failureRate)}
                  </p>
                </div>
                <div className="text-sm text-zinc-400 tabular-nums">
                  <span className="text-emerald-400">{reliability.overall.ok.toLocaleString()}</span> ok
                  <span className="mx-1.5 text-zinc-600">/</span>
                  <span className="text-red-400">{reliability.overall.failed.toLocaleString()}</span> failed
                  <span className="ml-1 text-zinc-600">in last {reliability.days}d</span>
                </div>
                <div className="text-sm text-zinc-400 tabular-nums">
                  <span className={reliability.overall.currentlyFailed > 0 ? "text-amber-400" : "text-zinc-300"}>
                    {reliability.overall.currentlyFailed}
                  </span>{" "}
                  invoice{reliability.overall.currentlyFailed === 1 ? "" : "s"} currently failed
                </div>
              </div>

              {reliability.byTenant.length === 0 ? (
                <p className="px-5 py-3 text-sm text-zinc-500">No extraction activity in this window.</p>
              ) : (
                <div className="divide-y divide-zinc-800/60">
                  {reliability.byTenant.map((t) => {
                    const chips = Object.entries(t.errorBreakdown).filter(([, n]) => n > 0);
                    return (
                      <div key={t.tenantId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-5 py-3 text-sm">
                        <span className="text-zinc-300">{t.tenantName}</span>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 tabular-nums">
                          {chips.map(([type, n]) => (
                            <span
                              key={type}
                              className="rounded-md bg-red-500/10 px-1.5 py-0.5 text-xs text-red-300"
                            >
                              {ERROR_TYPE_LABEL[type] ?? type} {n}
                            </span>
                          ))}
                          {t.currentlyFailed > 0 && (
                            <span className="text-xs text-amber-400">{t.currentlyFailed} stuck</span>
                          )}
                          <span className="text-zinc-500">
                            {t.ok.toLocaleString()} ok / {t.failed.toLocaleString()} failed
                          </span>
                          <span className={cn("w-14 text-right font-medium", failureRateColor(t.failureRate))}>
                            {formatPct(t.failureRate)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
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
