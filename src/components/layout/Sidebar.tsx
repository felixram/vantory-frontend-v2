"use client";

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
  ListChecks,
  SlidersHorizontal,
  Boxes,
  History,
  BarChart3,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useNavigationGuard } from "@/hooks/useNavigationGuard";
import { LocationSwitcher } from "./LocationSwitcher";

const baseNavLinks = [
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
const approvalsLink = { href: "/approvals", label: "Approvals", icon: CheckSquare };

// stockMovement.getAll is adminProcedure (elevated roles only) server-side —
// same reasoning as Approvals above.
const stockMovementsLink = { href: "/stock-movements", label: "Stock Movements", icon: History };

// getCountsForReview/getCountItems/saveCountSortOrder/generateMagicLink are
// all adminProcedure — same reasoning as Approvals/Stock Movements above.
// Count itself stays in baseNavLinks since every role counts.
const countReviewLink = { href: "/count/review", label: "Count Review", icon: ListChecks };
const countAdminLink = { href: "/count/admin", label: "Count Setup", icon: SlidersHorizontal };

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isElevated } = useAuth();
  const allowNavigation = useNavigationGuard();

  const navLinks = isElevated
    ? baseNavLinks.flatMap((link) => {
        if (link.href === "/purchase-orders") return [link, approvalsLink];
        if (link.href === "/stock") return [link, stockMovementsLink];
        if (link.href === "/count") return [link, countReviewLink, countAdminLink];
        return [link];
      })
    : baseNavLinks;

  // Segment-boundary match, not a plain prefix check — "/stock-movements"
  // must not also light up the "/stock" link just because the strings
  // happen to share a prefix. "/count" needs the same exact-match treatment
  // as "/dashboard", but for the opposite reason: "/count/review" and
  // "/count/admin" ARE genuinely nested under "/count" by URL structure (not
  // string-prefix false positives), and both have their own sidebar entries
  // — a prefix match would light up "Count" simultaneously with "Count
  // Review"/"Count Setup" instead of just the one you're actually on.
  const EXACT_MATCH_ONLY = new Set(["/dashboard", "/count"]);
  const isActive = (href: string) =>
    EXACT_MATCH_ONLY.has(href) ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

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
          <div className="mb-3 flex items-center gap-3 rounded-lg p-2">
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
            </div>
          </div>
        )}

        <button
          onClick={async () => {
            await logout();
            router.push("/login");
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
