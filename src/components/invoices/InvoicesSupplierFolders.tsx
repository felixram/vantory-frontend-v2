"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Building2, Inbox, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { InvoiceRow, type InvoiceListItem } from "./InvoicesTable";
import { cn } from "@/lib/utils";

interface SupplierGroup {
  supplierId: string;
  supplierName: string;
  count: number;
  lastActivity: string | null;
}

interface InvoicesSupplierFoldersProps {
  groups: SupplierGroup[];
  unmatched: { count: number; lastActivity: string | null };
  status: string;
  search: string;
  /** Effective (possibly sidebar-locked) location id, or "" for all. */
  locationId: string;
}

/** How many invoices each folder shows before "See all N →" takes over. */
const FOLDER_PREVIEW = 10;

function formatLastActivity(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function drillInHref(opts: { supplierId?: string; unmatched?: boolean; status: string; search: string; locationId: string }): string {
  const params = new URLSearchParams();
  if (opts.supplierId) params.set("supplier", opts.supplierId);
  if (opts.unmatched) params.set("unmatched", "1");
  if (opts.status) params.set("status", opts.status);
  if (opts.search) params.set("search", opts.search);
  if (opts.locationId) params.set("location", opts.locationId);
  const qs = params.toString();
  return qs ? `/invoices?${qs}` : "/invoices";
}

export function InvoicesSupplierFolders({ groups, unmatched, status, search, locationId }: InvoicesSupplierFoldersProps) {
  if (groups.length === 0 && unmatched.count === 0) {
    return (
      <div className="rounded-2xl border border-indigo-900/30 bg-zinc-900/80 py-16 text-center">
        <p className="text-sm text-zinc-500">No invoices match these filters.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {groups.map((g) => (
        <SupplierFolder
          key={g.supplierId}
          title={g.supplierName}
          icon={<Building2 className="h-4 w-4 text-indigo-400" />}
          count={g.count}
          lastActivity={g.lastActivity}
          seeAllHref={drillInHref({ supplierId: g.supplierId, status, search, locationId })}
          query={{
            supplierId: g.supplierId,
            status: status || undefined,
            search: search || undefined,
            locationId: locationId || undefined,
            limit: FOLDER_PREVIEW,
          }}
        />
      ))}

      {unmatched.count > 0 && (
        <SupplierFolder
          title="Unmatched / Unknown sender"
          icon={<Inbox className="h-4 w-4 text-amber-400" />}
          count={unmatched.count}
          lastActivity={unmatched.lastActivity}
          tone="amber"
          seeAllHref={drillInHref({ unmatched: true, status, search, locationId })}
          query={{
            unmatched: true,
            status: status || undefined,
            search: search || undefined,
            locationId: locationId || undefined,
            limit: FOLDER_PREVIEW,
          }}
        />
      )}
    </div>
  );
}

interface SupplierFolderProps {
  title: string;
  icon: React.ReactNode;
  count: number;
  lastActivity: string | null;
  seeAllHref: string;
  query: {
    supplierId?: string;
    unmatched?: boolean;
    status?: string;
    search?: string;
    locationId?: string;
    limit: number;
  };
  tone?: "indigo" | "amber";
}

function SupplierFolder({ title, icon, count, lastActivity, seeAllHref, query, tone = "indigo" }: SupplierFolderProps) {
  const [open, setOpen] = useState(false);

  // Only hits the API once the folder is first opened; react-query then
  // caches it for the rest of the session.
  const { data, isLoading } = trpc.invoice.getAll.useQuery(query, {
    enabled: open,
    refetchOnWindowFocus: false,
  });

  const invoices = (data?.results ?? []) as InvoiceListItem[];
  const lastSeen = formatLastActivity(lastActivity);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border bg-zinc-900/80",
        tone === "amber" ? "border-amber-500/20" : "border-indigo-900/30"
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-indigo-950/20"
      >
        <ChevronRight className={cn("h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200", open && "rotate-90")} />
        <span className="shrink-0">{icon}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-200">{title}</span>
        {lastSeen && <span className="hidden shrink-0 text-[11px] text-zinc-600 sm:inline">Last received {lastSeen}</span>}
        <span
          className={cn(
            "flex h-6 min-w-[1.5rem] shrink-0 items-center justify-center rounded-full px-2 text-xs font-semibold",
            tone === "amber" ? "bg-amber-500/15 text-amber-300" : "bg-indigo-500/15 text-indigo-300"
          )}
        >
          {count}
        </span>
      </button>

      {open && (
        <div className="border-t border-indigo-900/20">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading invoices…
            </div>
          ) : invoices.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">No invoices in this folder.</p>
          ) : (
            <>
              <div className="divide-y divide-indigo-900/20">
                {invoices.map((invoice) => (
                  <InvoiceRow key={invoice.id} invoice={invoice} />
                ))}
              </div>
              {count > invoices.length && (
                <Link
                  href={seeAllHref}
                  className="flex items-center justify-center gap-1 border-t border-indigo-900/20 px-4 py-3 text-xs font-medium text-indigo-400 transition-colors hover:bg-indigo-950/20 hover:text-indigo-300"
                >
                  See all {count} invoices
                  <ChevronRight className="h-3 w-3" />
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
