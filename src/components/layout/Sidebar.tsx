"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Truck,
  Building2,
  ClipboardList,
  ClipboardCheck,
  CheckSquare,
  Eye,
  SlidersHorizontal,
  Boxes,
  History,
  Receipt,
  BarChart3,
  Percent,
  Users,
  LogOut,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useNavigationGuard } from "@/hooks/useNavigationGuard";
import { useSelectedLocation } from "@/hooks/useSelectedLocation";
import { trpc } from "@/lib/trpc";
import { LocationSwitcher } from "./LocationSwitcher";

interface NavChild {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavLink {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: NavChild[];
}

const baseNavLinks: NavLink[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/categories", label: "Categories", icon: FolderTree },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/locations", label: "Locations", icon: Building2 },
  { href: "/purchase-orders", label: "Purchase Orders", icon: ClipboardList },
  { href: "/stock", label: "Stock", icon: Boxes },
  { href: "/count", label: "Count", icon: ClipboardCheck },
  { href: "/reports", label: "Reports", icon: BarChart3 },
];

// Approval authority (approve/reject POs) is restricted to ADMIN/MANAGER on
// the backend permission matrix — hide the queue from USER accounts who'd
// only ever see an empty/forbidden page.
const approvalsLink: NavLink = { href: "/approvals", label: "Approvals", icon: CheckSquare };

// stockMovement.getAll is adminProcedure (elevated roles only) server-side —
// same reasoning as Approvals above.
const stockMovementsLink: NavLink = { href: "/stock-movements", label: "Stock Movements", icon: History };

// invoice.getAll/getById aren't hard-gated server-side (authedProcedure), but
// v1 keeps "Invoices" out of the nav for non-elevated users as a deliberate
// UX choice — front-line staff don't need to browse invoice matching/review.
// Direct navigation still works for everyone; only nav visibility differs.
const invoicesLink: NavLink = { href: "/invoices", label: "Invoices", icon: Receipt };

// taxRate.getAll/getById aren't hard-gated server-side either, but the page
// itself blocks non-elevated users outright (see tax-rates/page.tsx) — same
// pattern as Invoices above, just enforced with a 403 block instead of a
// read-only view since there's no "browse but can't edit" audience for
// finance config the way there is for invoice review.
const taxRatesLink: NavLink = { href: "/tax-rates", label: "Tax Rates", icon: Percent };

// user.getAll isn't hard-gated server-side (authedProcedure), but the page
// itself blocks non-elevated users outright (see users/page.tsx) — same
// 403-block pattern as Tax Rates above; managing team access isn't
// something a USER account should browse to even read-only.
const usersLink: NavLink = { href: "/users", label: "Users", icon: Users };

// Organization-wide settings, grouped: "General" (default currency — strict
// ADMIN, the page redirects non-admins) + "Tax Rates" (finance config,
// ADMIN/MANAGER). The parent lights up for any child even though /tax-rates
// isn't nested under /settings as a route.
const settingsLink: NavLink = {
  href: "/settings",
  label: "Settings",
  icon: SlidersHorizontal,
  children: [
    { href: "/settings", label: "General", icon: SlidersHorizontal },
    { href: "/tax-rates", label: "Tax Rates", icon: Percent },
  ],
};

// getCountsForReview/getCountItems/saveCountSortOrder/generateMagicLink are
// all adminProcedure. Non-elevated users only ever see "Count" (the tally
// screen) as a flat link — Review/Setup would just be empty/forbidden pages
// for them, same reasoning as Approvals/Stock Movements. Elevated users get
// all three grouped under one collapsible "Count" parent, matching v1's
// submenu pattern instead of three separate top-level entries.
const countLink: NavLink = {
  href: "/count",
  label: "Count",
  icon: ClipboardCheck,
  children: [
    { href: "/count", label: "Perform Count", icon: ClipboardCheck },
    { href: "/count/review", label: "Review Counts", icon: Eye },
    { href: "/count/admin", label: "Count Setup", icon: SlidersHorizontal },
  ],
};

interface SidebarProps {
  onNavigate?: () => void;
}

function NavParentWithChildren({
  link,
  parentActive,
  isChildActive,
  onNavigate,
}: {
  link: NavLink;
  parentActive: boolean;
  isChildActive: (href: string) => boolean;
  onNavigate: (e: React.MouseEvent) => void;
}) {
  const [open, setOpen] = useState(parentActive);
  const Icon = link.icon;

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 transition-all duration-200",
          parentActive
            ? "bg-gradient-to-r from-cyan-500/15 to-transparent text-white"
            : "text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200"
        )}
      >
        <div
          className={cn(
            "absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full transition-all duration-300",
            parentActive
              ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]"
              : "scale-y-0 bg-zinc-600 group-hover:scale-y-75"
          )}
        />
        <div
          className={cn(
            "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg transition-all duration-200",
            parentActive
              ? "bg-cyan-500/20 text-cyan-400 ring-1 ring-inset ring-cyan-500/25"
              : "bg-zinc-800/50 text-zinc-500 group-hover:bg-zinc-800 group-hover:text-zinc-300"
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <span className="flex-1 text-left text-sm font-medium">{link.label}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 flex-shrink-0 transition-transform duration-200",
            open ? "rotate-0" : "-rotate-90",
            parentActive ? "text-cyan-400" : "text-zinc-600"
          )}
        />
      </button>

      {open && link.children && (
        <div className="ml-6 mt-0.5 space-y-0.5 border-l border-zinc-800 pl-2">
          {link.children.map((child) => {
            const ChildIcon = child.icon;
            const active = isChildActive(child.href);

            return (
              <Link
                key={child.href}
                href={child.href}
                onClick={onNavigate}
                className={cn(
                  "group flex items-center gap-2.5 rounded-md px-2.5 py-2 transition-all duration-200",
                  active ? "bg-cyan-500/10 text-white" : "text-zinc-500 hover:bg-zinc-800/40 hover:text-zinc-300"
                )}
              >
                <div
                  className={cn(
                    "flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md transition-all duration-200",
                    active ? "text-cyan-400" : "text-zinc-600 group-hover:text-zinc-400"
                  )}
                >
                  <ChildIcon className="h-3.5 w-3.5" />
                </div>
                <span className={cn("text-xs font-medium", active && "text-cyan-100")}>{child.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isElevated } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const allowNavigation = useNavigationGuard();
  const { selectedLocationId } = useSelectedLocation();

  // Was fetched with no location filter at all — the badge showed the
  // tenant-wide pending count even while locked to a location with none
  // pending, out of sync with the Invoices page's own list/tab counts once
  // those were scoped to the lock.
  const { data: invoiceStats } = trpc.invoice.getStats.useQuery(
    { locationId: selectedLocationId ?? undefined },
    {
      enabled: isElevated,
      staleTime: 60_000,
      refetchInterval: 60_000,
    }
  );

  // Reports surfaces tenant-wide financial figures (stock value, PO totals,
  // supplier performance) restricted to ADMIN only (strictAdminProcedure)
  // — unlike Tax Rates/Users below it, which stay visible to MANAGER.
  const navLinks: NavLink[] = isElevated
    ? baseNavLinks.flatMap((link) => {
        if (link.href === "/purchase-orders") return [link, approvalsLink, invoicesLink];
        if (link.href === "/stock") return [link, stockMovementsLink];
        if (link.href === "/count") return [countLink];
        if (link.href === "/reports") return isAdmin ? [link, usersLink, settingsLink] : [taxRatesLink, usersLink];
        return [link];
      })
    : baseNavLinks.filter((link) => link.href !== "/reports");

  // Segment-boundary match, not a plain prefix check — "/stock-movements"
  // must not also light up the "/stock" link just because the strings
  // happen to share a prefix.
  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  // A child lights on an exact match, plus its own sub-routes — but only
  // when its href isn't a prefix of a sibling's (so "Perform Count"
  // (/count) stays dark on /count/review, while "Review Counts"
  // (/count/review) still lights on /count/review/[sessionId]).
  const isChildActive = (link: NavLink, href: string) =>
    pathname === href ||
    (pathname.startsWith(`${href}/`) &&
      !(link.children ?? []).some((c) => c.href !== href && c.href.startsWith(`${href}/`)));

  // A grouped parent lights whenever the path is under its own href or under
  // any child's href (children may live outside the parent's route, e.g.
  // Settings > Tax Rates).
  const isParentActive = (link: NavLink) =>
    pathname === link.href ||
    pathname.startsWith(`${link.href}/`) ||
    (link.children ?? []).some((c) => isChildActive(link, c.href));

  function handleNavClick(e: React.MouseEvent) {
    if (!allowNavigation()) {
      e.preventDefault();
      return;
    }
    onNavigate?.();
  }

  return (
    <aside className="relative flex h-full w-64 flex-shrink-0 flex-col overflow-hidden border-r border-zinc-800/60 bg-gradient-to-b from-zinc-950 via-zinc-950 to-zinc-900">
      <div className="pointer-events-none absolute -left-20 top-0 h-40 w-40 rounded-full bg-cyan-500/[0.03] blur-3xl" />

      {/* Header */}
      <div className="relative flex-shrink-0 border-b border-zinc-800/60 p-6">
        <Link href="/dashboard" onClick={handleNavClick} className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/5" />
            <div className="absolute inset-[1px] rounded-[11px] bg-zinc-950" />
            <span className="relative font-mono text-lg font-bold text-cyan-400">V</span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">Vantory</h1>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-600">
              Inventory
            </p>
          </div>
        </Link>
      </div>

      <LocationSwitcher />

      {/* Navigation */}
      <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <div className="space-y-1 p-3">
          {navLinks.map((link) => {
            if (link.children) {
              return (
                <NavParentWithChildren
                  key={link.href}
                  link={link}
                  parentActive={isParentActive(link)}
                  isChildActive={(href) => isChildActive(link, href)}
                  onNavigate={handleNavClick}
                />
              );
            }

            const Icon = link.icon;
            const active = isActive(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={handleNavClick}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all duration-200",
                  active
                    ? "bg-gradient-to-r from-cyan-500/15 to-transparent text-white"
                    : "text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200"
                )}
              >
                <div
                  className={cn(
                    "absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full transition-all duration-300",
                    active
                      ? "bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]"
                      : "scale-y-0 bg-zinc-600 group-hover:scale-y-75"
                  )}
                />
                <div
                  className={cn(
                    "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg transition-all duration-200",
                    active
                      ? "bg-cyan-500/20 text-cyan-400 ring-1 ring-inset ring-cyan-500/25"
                      : "bg-zinc-800/50 text-zinc-500 group-hover:bg-zinc-800 group-hover:text-zinc-300"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="flex-1 text-sm font-medium">{link.label}</span>
                {link.href === "/invoices" && !!invoiceStats?.pendingReview && (
                  <span className="flex h-5 min-w-[1.25rem] flex-shrink-0 items-center justify-center rounded-full bg-amber-500/20 px-1.5 text-[10px] font-bold text-amber-400">
                    {invoiceStats.pendingReview}
                  </span>
                )}
                <ChevronRight
                  className={cn(
                    "h-4 w-4 transition-all duration-200",
                    active
                      ? "text-cyan-400 opacity-100"
                      : "opacity-0 -translate-x-2 group-hover:opacity-50 group-hover:translate-x-0"
                  )}
                />
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="relative flex-shrink-0 border-t border-zinc-800/60 p-4">
        <div className="absolute left-4 right-4 top-0 h-px bg-gradient-to-r from-transparent via-zinc-700/50 to-transparent" />

        {user && (
          <Link
            href="/profile"
            onClick={handleNavClick}
            className="mb-3 flex items-center gap-3 rounded-lg p-2 transition-colors duration-150 hover:bg-zinc-800/60"
          >
            <div className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center">
              <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/5" />
              <div className="absolute inset-[1px] rounded-[11px] bg-zinc-900" />
              <span className="relative font-mono text-sm font-bold text-cyan-300">
                {user.name?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium capitalize text-white">{user.name}</p>
              <p className={cn("text-[11px] font-medium", isElevated ? "text-amber-500/80" : "text-zinc-600")}>
                {user.role === "ADMIN" ? "Administrator" : user.role === "MANAGER" ? "Manager" : "User"}
              </p>
              {user.tenantName && (
                <p className="truncate text-[11px] font-medium text-zinc-500">{user.tenantName}</p>
              )}
            </div>
          </Link>
        )}

        <button
          onClick={async () => {
            await logout();
            router.push("/sign-in");
          }}
          className="group flex w-full items-center gap-3 rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-3 py-2.5 text-sm font-medium text-zinc-500 transition-all duration-200 hover:border-rose-500/20 hover:bg-rose-500/[0.05] hover:text-rose-400"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-800/80 transition-colors duration-200 group-hover:bg-rose-500/20">
            <LogOut className="h-3.5 w-3.5 transition-colors duration-200 group-hover:text-rose-400" />
          </div>
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
