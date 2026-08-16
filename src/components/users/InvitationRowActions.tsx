"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RefreshCw, MoreHorizontal, Ban } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { trpc } from "@/lib/trpc";
import type { RouterOutputs } from "@/lib/trpc";

type PendingInvitation = RouterOutputs["user"]["getPendingInvitations"][number];

export function InvitationRowActions({ invitation }: { invitation: PendingInvitation }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [revokeOpen, setRevokeOpen] = useState(false);

  const resendMutation = trpc.user.resendInvitation.useMutation({
    onSuccess: () => {
      toast.success(`Invitation resent to ${invitation.email}`);
      // getPendingInvitations is fetched server-side in users/page.tsx, not
      // via useQuery on the client — invalidate() has nothing to refetch,
      // router.refresh() is what actually re-renders the list.
      utils.user.getPendingInvitations.invalidate();
      router.refresh();
    },
    onError: (error) => toast.error(error.message || "Failed to resend invitation"),
  });

  const revokeMutation = trpc.user.revokeInvitation.useMutation({
    onSuccess: () => {
      toast.success("Invitation revoked");
      utils.user.getPendingInvitations.invalidate();
      router.refresh();
    },
    onError: (error) => toast.error(error.message || "Failed to revoke invitation"),
  });

  async function handleRevoke() {
    try {
      await revokeMutation.mutateAsync({ id: invitation.id });
    } catch {
      // onError above already toasted the reason
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors duration-150 hover:bg-zinc-800 hover:text-zinc-300">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Open actions</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            disabled={resendMutation.isPending}
            onSelect={() => resendMutation.mutate({ email: invitation.email })}
          >
            <RefreshCw className="mr-2 h-4 w-4 text-cyan-400" />
            Resend Invitation
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-rose-400" onSelect={() => setRevokeOpen(true)}>
            <Ban className="mr-2 h-4 w-4" />
            Revoke
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        title="Revoke Invitation?"
        description={`Cancel the pending invitation to "${invitation.email}"? They won't be able to join using that invite link anymore.`}
        destructive
        confirmText="Revoke"
        onConfirm={handleRevoke}
        isLoading={revokeMutation.isPending}
      />
    </>
  );
}
