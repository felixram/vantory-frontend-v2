"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/useAuth";
import type { TeamMember } from "@/components/users/UsersTable";

const editUserSchema = z.object({
  role: z.enum(["ADMIN", "MANAGER", "USER"]),
  location_id: z.string().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type EditUserFormData = z.infer<typeof editUserSchema>;

function valuesFromUser(user: TeamMember): EditUserFormData {
  return {
    role: user.role as EditUserFormData["role"],
    location_id: user.location_id,
    status: user.status as EditUserFormData["status"],
  };
}

/**
 * No password field — Clerk owns credentials. No name/email either:
 * adminUpdate.ts doesn't accept them (only the self-service `update`
 * procedure can change your own name, and email is a Clerk-identity
 * webhook-synced mirror, not admin-editable at all).
 */
export function useEditUserForm(user: TeamMember, onSaved?: () => void) {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const isManager = currentUser?.role === "MANAGER";
  const isSubmittingRef = useRef(false);
  const utils = trpc.useUtils();

  const form = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
    // `values` (not `defaultValues`) so reopening Edit after a save reflects
    // the fresh user prop — see useSupplierForm.ts for why this matters.
    values: valuesFromUser(user),
  });

  const updateMutation = trpc.user.adminUpdate.useMutation({
    onSuccess: () => {
      toast.success("Team member updated!");
      utils.user.getAll.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to update team member"),
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  async function handleSave(e: React.BaseSyntheticEvent) {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    const valid = await form.trigger();
    if (!valid) {
      isSubmittingRef.current = false;
      return;
    }

    const data = form.getValues();
    updateMutation.mutate({
      userId: user.id,
      role: data.role,
      status: data.status,
      // Managers must omit location_id entirely — the backend treats its
      // mere presence (even unchanged) as an attempted location move, which
      // only an admin can do.
      ...(isManager ? {} : { location_id: data.role === "ADMIN" ? null : data.location_id }),
    });
  }

  return {
    form,
    handleSave,
    isSaving: updateMutation.isPending,
    isManager,
  };
}
