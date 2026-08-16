import { Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RouterOutputs } from "@/lib/trpc";
import { UserRowActions } from "./UserRowActions";

export type TeamMember = RouterOutputs["user"]["getAll"]["results"][number];

const HEAD_CELL = "overflow-hidden py-3 text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500";
const CELL = "py-3";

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

function RoleBadge({ role }: { role: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        ROLE_STYLES[role] ?? ROLE_STYLES.USER
      )}
    >
      {ROLE_LABELS[role] ?? role}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isActive = status === "ACTIVE";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        isActive ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/25" : "bg-zinc-800/60 text-zinc-500 ring-zinc-700/60"
      )}
    >
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

export function UsersTable({ users }: { users: TeamMember[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80">
      <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

      <table className="w-full table-fixed text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-800/60">
            <th className={`w-[28%] pl-5 pr-3 ${HEAD_CELL}`}>Name</th>
            <th className={`hidden truncate px-3 sm:table-cell ${HEAD_CELL}`}>Email</th>
            <th className={`w-28 px-3 ${HEAD_CELL}`}>Role</th>
            <th className={`hidden truncate px-3 lg:table-cell ${HEAD_CELL}`}>Location</th>
            <th className={`w-24 px-3 ${HEAD_CELL}`}>Status</th>
            <th className="w-12 pl-3 pr-3 sm:pr-5" />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const deactivated = !!user.deletedAt;
            return (
              <tr
                key={user.id}
                className={cn(
                  "border-b border-zinc-800/40 transition-colors duration-150 last:border-b-0 hover:bg-zinc-800/30",
                  deactivated && "opacity-60"
                )}
              >
                <td className={`pl-5 pr-3 ${CELL}`}>
                  <span className="block truncate font-medium text-white" title={`${user.name} ${user.lastName}`}>
                    {user.name} {user.lastName}
                  </span>
                  <span className="block truncate text-[11px] text-zinc-600 sm:hidden">{user.email}</span>
                </td>
                <td className={`hidden px-3 text-xs text-zinc-400 sm:table-cell ${CELL}`}>
                  <span className="block truncate" title={user.email}>
                    {user.email}
                  </span>
                </td>
                <td className={`px-3 ${CELL}`}>
                  <RoleBadge role={user.role} />
                </td>
                <td className={`hidden px-3 text-zinc-400 lg:table-cell ${CELL}`}>
                  <span className="block truncate">{user.location_name ?? "—"}</span>
                </td>
                <td className={`px-3 ${CELL}`}>
                  <StatusBadge status={user.status} />
                </td>
                <td className="py-2 pl-3 pr-3 sm:pr-5">
                  <UserRowActions user={user} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function UsersEmptyState({ search, isFiltered }: { search?: string; isFiltered?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 p-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
        <Users className="h-6 w-6 text-zinc-600" />
      </div>
      {search ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No team members found matching &quot;{search}&quot;</p>
          <p className="mt-1 text-xs text-zinc-600">Try adjusting your search terms</p>
        </>
      ) : isFiltered ? (
        <>
          <p className="text-sm font-medium text-zinc-400">No team members match these filters</p>
          <p className="mt-1 text-xs text-zinc-600">Try a different role, status, or location</p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-zinc-400">No team members yet</p>
          <p className="mt-1 text-xs text-zinc-600">Invite your first team member to get started</p>
        </>
      )}
    </div>
  );
}
