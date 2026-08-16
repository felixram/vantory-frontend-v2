"use client";

import { Edit2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Combobox } from "@/components/products/Combobox";
import { useEditUserForm } from "@/hooks/useEditUserForm";
import { useLocations } from "@/hooks/useLocations";
import type { TeamMember } from "./UsersTable";

const ALL_ROLE_OPTIONS = [
  { id: "ADMIN", name: "Admin" },
  { id: "MANAGER", name: "Manager" },
  { id: "USER", name: "User" },
];
const MANAGER_ROLE_OPTIONS = [{ id: "USER", name: "User" }];

const STATUS_OPTIONS = [
  { id: "ACTIVE", name: "Active" },
  { id: "INACTIVE", name: "Inactive" },
];

interface UserEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: TeamMember;
}

export function UserEditDialog({ open, onOpenChange, user }: UserEditDialogProps) {
  const { locations } = useLocations();
  const { form, handleSave, isSaving, isManager } = useEditUserForm(user, () => onOpenChange(false));
  const role = form.watch("role");

  function handleOpenChange(next: boolean) {
    if (!next) form.reset();
    onOpenChange(next);
  }

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <div className="absolute left-0 right-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
              <Edit2 className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <DialogTitle>Edit Team Member</DialogTitle>
              <DialogDescription>
                {user.name} {user.lastName} — {user.email}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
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

          {!isManager && role !== "ADMIN" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">
                Location
                <span className="ml-0.5 text-rose-400">*</span>
              </label>
              <Combobox
                value={form.watch("location_id") || ""}
                onChange={(id) => form.setValue("location_id", id)}
                options={locations}
                placeholder="Select a location..."
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Status</label>
            <Combobox
              value={form.watch("status")}
              onChange={(id) => form.setValue("status", id as "ACTIVE" | "INACTIVE")}
              options={STATUS_OPTIONS}
            />
          </div>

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
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
