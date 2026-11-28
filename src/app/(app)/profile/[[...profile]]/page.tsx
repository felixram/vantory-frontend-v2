"use client";

import { useState } from "react";
import { UserProfile } from "@clerk/nextjs";
import { UserRound, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useDemoMode } from "@/hooks/useDemoMode";
import { DeleteOrganizationDialog } from "@/components/profile/DeleteOrganizationDialog";

// Mirrors UsersTable.tsx's RoleBadge/StatusBadge — small enough, and used in
// just these two places across the app, to keep local rather than share.
const ROLE_STYLES: Record<string, string> = {
  ADMIN: "bg-amber-500/10 text-amber-400 ring-amber-500/25",
  MANAGER: "bg-violet-500/10 text-violet-400 ring-violet-500/25",
  USER: "bg-zinc-800/60 text-zinc-400 ring-zinc-700/60",
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  USER: "User",
};

export default function ProfilePage() {
  const { user, isAdmin, isLoading } = useAuth();
  const isDemoMode = useDemoMode();
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen p-6 lg:p-8">
        <p className="text-sm text-zinc-500">Loading...</p>
      </div>
    );
  }

  const isActive = user.status === "ACTIVE";

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <UserRound className="h-5 w-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Profile</h1>
          <p className="text-sm text-zinc-500">Your account and organization</p>
        </div>
      </div>

      {/* Identity card */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-6">
        <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <div className="flex items-center gap-5">
          <div className="relative flex h-16 w-16 flex-shrink-0 items-center justify-center">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/5" />
            <div className="absolute inset-[1px] rounded-[15px] bg-zinc-900" />
            <span className="relative font-mono text-xl font-bold text-cyan-300">
              {user.name?.charAt(0).toUpperCase() || "U"}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-semibold capitalize text-white">
              {user.name} {user.last_name}
            </h2>
            <p className="truncate text-sm text-zinc-500">{user.email}</p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
                  ROLE_STYLES[user.role] ?? ROLE_STYLES.USER
                )}
              >
                {ROLE_LABELS[user.role] ?? user.role}
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
                  isActive
                    ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/25"
                    : "bg-zinc-800/60 text-zinc-500 ring-zinc-700/60"
                )}
              >
                {isActive ? "Active" : "Inactive"}
              </span>
              {user.tenantName && (
                <span className="inline-flex items-center rounded-lg bg-zinc-800/60 px-2.5 py-0.5 text-xs font-medium text-zinc-400 ring-1 ring-inset ring-zinc-700/60">
                  {user.tenantName}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Clerk-managed account settings — name/email/avatar, password, MFA,
          active sessions. Not reimplemented locally: name/email/role are a
          webhook-synced read mirror of Clerk, so editing them anywhere but
          here would just get overwritten on the next sync. Skipped
          entirely in demo mode: there's no real Clerk session behind the
          demo identity, and <UserProfile/> throws if asked to render
          without one. */}
      {isDemoMode ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 text-sm text-zinc-400">
          Account settings (name, email, password, MFA) aren&apos;t available in this read-only demo — there&apos;s no
          real account behind it. Sign up to manage your own.
        </div>
      ) : (
        <div className="[&>div]:w-full [&>div]:max-w-none">
          <UserProfile routing="path" path="/profile" />
        </div>
      )}

      {isAdmin && user.tenantName && (
        <div className="overflow-hidden rounded-2xl border border-rose-500/20 bg-zinc-900/50">
          <div className="border-b border-rose-500/20 p-5">
            <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
              <AlertTriangle className="h-5 w-5 text-rose-400" />
              Danger Zone
            </h3>
            <p className="mt-1 text-sm text-zinc-500">Irreversible actions for your organization</p>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">Delete Organization</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Permanently delete <span className="text-zinc-300">{user.tenantName}</span> and remove access for
                  all team members.
                </p>
              </div>
              <button
                onClick={() => setDeleteOpen(true)}
                className="flex flex-shrink-0 items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-400 transition-colors duration-150 hover:bg-rose-500/20 hover:text-rose-300"
              >
                Delete
              </button>
            </div>
          </div>

          <DeleteOrganizationDialog open={deleteOpen} onOpenChange={setDeleteOpen} tenantName={user.tenantName} />
        </div>
      )}
    </div>
  );
}
