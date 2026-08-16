import { Mail } from "lucide-react";
import type { RouterOutputs } from "@/lib/trpc";
import { InvitationRowActions } from "./InvitationRowActions";

type PendingInvitation = RouterOutputs["user"]["getPendingInvitations"][number];

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  USER: "User",
};

export function PendingInvitationsSection({ invitations }: { invitations: PendingInvitation[] }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Mail className="h-3.5 w-3.5 text-amber-400" />
        <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">
          Pending Invitations
          <span className="ml-1.5 text-zinc-600">({invitations.length})</span>
        </h2>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/[0.04] via-zinc-900 to-zinc-900/80">
        <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />

        <table className="w-full table-fixed text-left text-sm">
          <tbody>
            {invitations.map((invitation) => (
              <tr
                key={invitation.id}
                className="border-b border-amber-500/10 transition-colors duration-150 last:border-b-0 hover:bg-amber-500/[0.03]"
              >
                <td className="py-2.5 pl-5 pr-3">
                  <span className="block truncate text-sm font-medium text-white" title={invitation.email}>
                    {invitation.email}
                  </span>
                </td>
                <td className="w-24 px-3 py-2.5">
                  <span className="inline-flex items-center rounded-lg bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-400 ring-1 ring-inset ring-amber-500/25">
                    {ROLE_LABELS[invitation.role] ?? invitation.role}
                  </span>
                </td>
                <td className="hidden w-40 px-3 py-2.5 text-xs text-zinc-500 sm:table-cell">
                  Invited {new Date(invitation.createdAt).toLocaleDateString()}
                </td>
                <td className="w-12 py-2 pl-3 pr-3 sm:pr-5">
                  <InvitationRowActions invitation={invitation} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
