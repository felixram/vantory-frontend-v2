"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Edit2, MoreHorizontal, RotateCcw, Trash2, UserX } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReasonDialog } from "@/components/ui/reason-dialog";
import { UserEditDialog } from "./UserEditDialog";
import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import type { TeamMember } from "./UsersTable";

export function UserRowActions({ user }: { user: TeamMember }) {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const utils = trpc.useUtils();
  const [editOpen, setEditOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [hardDeleteOpen, setHardDeleteOpen] = useState(false);

  const deactivateMutation = trpc.user.delete.useMutation({
    onSuccess: () => {
      toast.success("Team member deactivated");
      utils.user.getAll.invalidate();
      router.refresh();
    },
    onError: (error) => toast.error(error.message || "Failed to deactivate team member"),
  });

  const reactivateMutation = trpc.user.reactivate.useMutation({
    onSuccess: () => {
      toast.success("Team member reactivated");
      utils.user.getAll.invalidate();
      router.refresh();
    },
    onError: (error) => toast.error(error.message || "Failed to reactivate team member"),
  });

  const hardDeleteMutation = trpc.user.hardDelete.useMutation({
    onSuccess: () => {
      toast.success("Team member permanently deleted");
      utils.user.getAll.invalidate();
      router.refresh();
    },
    onError: (error) => toast.error(error.message || "Failed to permanently delete team member"),
  });

  // Can't deactivate/edit/delete yourself from this screen — avoids an admin
  // accidentally locking themselves out, mirroring v1's same restriction.
  if (currentUser?.id === user.id) {
    return <span className="block px-3 text-center text-xs text-zinc-600">You</span>;
  }

  const deactivated = !!user.deletedAt;

  async function handleDeactivate() {
    try {
      await deactivateMutation.mutateAsync({ userId: user.id });
    } catch {
      // onError above already toasted the reason
    }
  }

  async function handleReactivate() {
    try {
      await reactivateMutation.mutateAsync({ userId: user.id });
    } catch {
      // onError above already toasted the reason
    }
  }

  async function handleHardDelete(reason: string) {
    try {
      await hardDeleteMutation.mutateAsync({ userId: user.id, reason });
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
          {deactivated ? (
            <>
              <DropdownMenuItem onSelect={() => setReactivateOpen(true)}>
                <RotateCcw className="mr-2 h-4 w-4 text-emerald-400" />
                Reactivate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-rose-400" onSelect={() => setHardDeleteOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Permanently
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                <Edit2 className="mr-2 h-4 w-4 text-amber-400" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-rose-400" onSelect={() => setDeactivateOpen(true)}>
                <UserX className="mr-2 h-4 w-4" />
                Deactivate
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <UserEditDialog open={editOpen} onOpenChange={setEditOpen} user={user} />

      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Deactivate team member?"
        description={`"${user.name} ${user.lastName}" will be marked inactive and lose access to the system. You can reactivate them later.`}
        destructive
        confirmText="Deactivate"
        onConfirm={handleDeactivate}
        isLoading={deactivateMutation.isPending}
      />

      <ConfirmDialog
        open={reactivateOpen}
        onOpenChange={setReactivateOpen}
        title="Reactivate team member?"
        description={`Restore "${user.name} ${user.lastName}"'s access to the system.`}
        confirmText="Reactivate"
        onConfirm={handleReactivate}
        isLoading={reactivateMutation.isPending}
      />

      <ReasonDialog
        open={hardDeleteOpen}
        onOpenChange={setHardDeleteOpen}
        title="Permanently delete team member?"
        description={`This cannot be undone. "${user.name} ${user.lastName}" will be permanently removed, including their Clerk account. Blocked if they have any purchase order audit history.`}
        actionLabel="Delete Permanently"
        destructive
        minLength={10}
        placeholder="Explain why this account is being permanently deleted (min. 10 characters)..."
        onConfirm={handleHardDelete}
        isLoading={hardDeleteMutation.isPending}
      />
    </>
  );
}
