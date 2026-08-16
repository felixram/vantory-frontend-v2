"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/useAuth";

const inviteSchema = z
  .object({
    email: z.string().trim().email("Invalid email format"),
    role: z.enum(["ADMIN", "MANAGER", "USER"]),
    location_id: z.string().nullable(),
  })
  .refine((data) => data.role === "ADMIN" || !!data.location_id, {
    message: "Location is required for this role",
    path: ["location_id"],
  });

export type InviteUserFormData = z.infer<typeof inviteSchema>;

/**
 * Invite-only — there's no "create user with a password" path anymore
 * (Clerk owns credentials). The invitee sets their own name on Clerk's
 * sign-up form when they accept, so this form never collects one.
 */
export function useInviteUserForm(onSaved?: () => void) {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const isManager = currentUser?.role === "MANAGER";
  // Synchronous double-submit guard — see useSupplierForm.ts for why this
  // can't just be mutation.isPending.
  const isSubmittingRef = useRef(false);
  const utils = trpc.useUtils();

  const emptyValues: InviteUserFormData = {
    email: "",
    role: "USER",
    location_id: isManager ? (currentUser?.location_id ?? null) : null,
  };

  const form = useForm<InviteUserFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: emptyValues,
  });

  const inviteMutation = trpc.user.invite.useMutation({
    onSuccess: () => {
      toast.success("Invitation sent!");
      form.reset(emptyValues);
      utils.user.getPendingInvitations.invalidate();
      router.refresh();
      onSaved?.();
    },
    onError: (error) => toast.error(error.message || "Failed to send invitation"),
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
    inviteMutation.mutate({
      email: data.email.trim(),
      role: data.role,
      location_id: data.role === "ADMIN" ? null : data.location_id,
    });
  }

  return {
    form,
    handleSave,
    isSaving: inviteMutation.isPending,
    isManager,
  };
}
