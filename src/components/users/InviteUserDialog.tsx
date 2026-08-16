"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "@/components/products/FormField";
import { Combobox } from "@/components/products/Combobox";
import { useInviteUserForm } from "@/hooks/useInviteUserForm";
import { useLocations } from "@/hooks/useLocations";

const ALL_ROLE_OPTIONS = [
  { id: "ADMIN", name: "Admin" },
  { id: "MANAGER", name: "Manager" },
  { id: "USER", name: "User" },
];
const MANAGER_ROLE_OPTIONS = [{ id: "USER", name: "User" }];

function InviteUserForm({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const { locations } = useLocations();
  const { form, handleSave, isSaving, isManager } = useInviteUserForm(() => onOpenChange(false));
  const role = form.watch("role");

  function handleOpenChange(next: boolean) {
    if (!next) form.reset();
    onOpenChange(next);
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
              <UserPlus className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <DialogTitle>Invite Team Member</DialogTitle>
              <DialogDescription>They&apos;ll receive an email to set up their account</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <FormField control={form.control} name="email" label="Email" placeholder="name@example.com" required />

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Role</label>
            <Combobox
              value={role}
              onChange={(id) => {
                form.setValue("role", id as "ADMIN" | "MANAGER" | "USER");
                if (id === "ADMIN") form.setValue("location_id", null);
              }}
              options={isManager ? MANAGER_ROLE_OPTIONS : ALL_ROLE_OPTIONS}
              disabled={isManager}
            />
          </div>

          {role !== "ADMIN" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">
                Location
                <span className="ml-0.5 text-rose-400">*</span>
              </label>
              <Combobox
                value={form.watch("location_id") || ""}
                onChange={(id) => form.setValue("location_id", id)}
                options={locations}
                disabled={isManager}
                placeholder="Select a location..."
              />
              {form.formState.errors.location_id && (
                <p className="text-xs text-rose-400">Location is required for this role</p>
              )}
            </div>
          )}

          <DialogFooter>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2.5 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
            >
              {isSaving ? "Sending..." : "Send Invitation"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function InviteUserDialog() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex flex-shrink-0 items-center gap-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-4 py-2.5 text-sm font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors duration-150 hover:from-cyan-500/30 hover:to-cyan-600/20"
      >
        <UserPlus className="h-4 w-4" />
        <span className="hidden sm:inline">Invite User</span>
      </button>

      {open && <InviteUserForm onOpenChange={setOpen} />}
    </>
  );
}
