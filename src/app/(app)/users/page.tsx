import { Users, ShieldAlert } from "lucide-react";
import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { UsersFilters } from "@/components/users/UsersFilters";
import { UsersTable, UsersEmptyState, type TeamMember } from "@/components/users/UsersTable";
import { UsersPagination } from "@/components/users/UsersPagination";
import { PendingInvitationsSection } from "@/components/users/PendingInvitationsSection";
import { InviteUserDialog } from "@/components/users/InviteUserDialog";
import { UserAuditLogDialog } from "@/components/users/UserAuditLogDialog";

const PAGE_SIZE = 20;
const ELEVATED_ROLES = new Set(["ADMIN", "MANAGER"]);

interface UsersPageProps {
  searchParams: Promise<{
    search?: string;
    role?: string;
    status?: string;
    location?: string;
    page?: string;
  }>;
}

export default async function UsersPage({ searchParams }: UsersPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const role = params.role ?? "";
  const status = params.status ?? "";
  const location = params.location ?? "";
  const page = Math.max(1, Number(params.page) || 1);
  const lockedLocationId = await getSelectedLocationId();
  const effectiveLocationId = lockedLocationId ?? (location || undefined);

  const trpc = createServerTrpc();

  let currentUser;
  try {
    currentUser = await trpc.auth.current.query();
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  if (!ELEVATED_ROLES.has(currentUser.role)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <ShieldAlert className="h-10 w-10 text-zinc-700" />
        <p className="text-sm text-zinc-400">You don&apos;t have permission to access this page.</p>
      </div>
    );
  }

  let data;
  let invitations;
  let lockedLocationName: string | null = null;
  try {
    [data, invitations, lockedLocationName] = await Promise.all([
      trpc.user.getAll.query({
        search: search || undefined,
        role: role || undefined,
        status: status || undefined,
        location_id: effectiveLocationId,
        // Deactivated team members stay visible by default (same as v1) —
        // otherwise there'd be no way to find them again to Reactivate or
        // Hard Delete once deactivated. The Status filter still lets an
        // admin narrow to just Active or just Inactive.
        includeDeleted: true,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      }),
      trpc.user.getPendingInvitations.query(),
      lockedLocationId ? trpc.location.getById.query({ id: lockedLocationId }).then((loc: { name: string }) => loc.name) : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  const users = data.results as TeamMember[];
  const { pagination } = data;
  const isFiltered = Boolean(search || role || status || location);

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <Users className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Users</h1>
            <p className="text-sm text-zinc-500">Manage your team&apos;s access</p>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-3">
          <UserAuditLogDialog />
          <InviteUserDialog />
        </div>
      </div>

      {invitations.length > 0 && <PendingInvitationsSection invitations={invitations} />}

      <UsersFilters search={search} role={role} status={status} location={location} lockedLocationName={lockedLocationName} />

      {users.length === 0 ? (
        <UsersEmptyState search={search || undefined} isFiltered={isFiltered} />
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + PAGE_SIZE, pagination.total)} of{" "}
            {pagination.total} team members
          </p>
          <UsersTable users={users} />
          <UsersPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            search={search}
            role={role}
            status={status}
            location={location}
          />
        </>
      )}
    </div>
  );
}
