"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Mail, Link2, RefreshCcw, Users } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Combobox } from "@/components/products/Combobox";
import { CopyableText } from "@/components/ui/copyable-text";

interface MagicLinkGeneratorProps {
  /** Locations this user is allowed to manage — already scoped server-side (MANAGER gets just their own). */
  locations: { id: string; name: string }[];
  /** ADMIN can switch between locations; MANAGER is locked to their own. */
  isAdmin: boolean;
  /** MANAGER's own location — ignored when isAdmin is true. */
  defaultLocationId: string | null;
}

/**
 * On-demand magic-link generation for USER-role staff at a location. No
 * designated-counter/recurring-schedule concept — that was v1 header copy
 * with no backing API (only generateMagicLink is actually wired). This is
 * a straightforward location -> user list -> generate/copy or email-sent
 * flow, using this app's existing `user.getAll` procedure to list
 * USER-role staff (no new backend needed).
 */
export function MagicLinkGenerator({ locations, isAdmin, defaultLocationId }: MagicLinkGeneratorProps) {
  const [selectedLocationId, setSelectedLocationId] = useState(isAdmin ? "" : (defaultLocationId ?? ""));
  const locationId = isAdmin ? selectedLocationId : (defaultLocationId ?? "");

  // Generated links that haven't been emailed (fallback for when email
  // sending is unavailable/misconfigured) — kept keyed by userId so
  // multiple rows can show their own copy-link card independently.
  const [links, setLinks] = useState<Record<string, string>>({});

  const { data: users, isLoading: isLoadingUsers } = trpc.user.getAll.useQuery(
    { role: "USER", status: "ACTIVE", location_id: locationId },
    { enabled: !!locationId, refetchOnWindowFocus: false }
  );

  const generateMutation = trpc.inventoryCount.generateMagicLink.useMutation({
    onSuccess: (data) => {
      const user = (users ?? []).find((u) => u.id === data.userId);
      const name = user ? `${user.name} ${user.lastName}`.trim() : "user";
      if (data.emailSent) {
        toast.success(`Count link emailed to ${name}`);
        setLinks((prev) => {
          const next = { ...prev };
          delete next[data.userId];
          return next;
        });
      } else {
        setLinks((prev) => ({ ...prev, [data.userId]: data.magicLink }));
        toast.success(`Link generated for ${name} — copy it below`);
      }
    },
    onError: (err) => toast.error(err.message || "Failed to generate count link"),
  });

  function handleGenerate(userId: string) {
    generateMutation.mutate({ userId });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-zinc-500">Generate a one-off count link for a staff member at a location.</p>

        {isAdmin && (
          <div className="w-full sm:ml-auto sm:w-64">
            <Combobox
              value={selectedLocationId}
              options={locations}
              onChange={setSelectedLocationId}
              placeholder="Select location"
            />
          </div>
        )}

        {!isAdmin && defaultLocationId && (
          <span className="text-sm text-zinc-400 sm:ml-auto">
            {locations.find((l) => l.id === defaultLocationId)?.name ?? "Your Location"}
          </span>
        )}
      </div>

      {!locationId && (
        <div className="flex h-40 items-center justify-center rounded-xl border border-zinc-800/60 bg-zinc-900/20">
          <p className="text-sm text-zinc-500">Select a location to see its staff.</p>
        </div>
      )}

      {locationId && isLoadingUsers && (
        <div className="flex h-40 items-center justify-center rounded-xl border border-zinc-800/60 bg-zinc-900/20">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-cyan-400" />
        </div>
      )}

      {locationId && !isLoadingUsers && (users ?? []).length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-zinc-800/60 bg-zinc-900/20 p-10 text-center">
          <Users className="h-8 w-8 text-zinc-700" />
          <p className="text-sm text-zinc-500">No active USER-role staff at this location.</p>
        </div>
      )}

      {locationId && !isLoadingUsers && (users ?? []).length > 0 && (
        <div className="space-y-2">
          {(users ?? []).map((user) => {
            const initials = `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
            const fullName = `${user.name} ${user.lastName}`.trim();
            const isPending = generateMutation.isPending && generateMutation.variables?.userId === user.id;
            const pendingLink = links[user.id];

            return (
              <div key={user.id} className="overflow-hidden rounded-xl border border-zinc-800/60 bg-zinc-900/30">
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-zinc-300 ring-2 ring-zinc-700/50">
                    {initials}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{fullName}</p>
                    <p className="truncate text-xs text-zinc-500">{user.email}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleGenerate(user.id)}
                    disabled={generateMutation.isPending}
                    className="flex h-8 flex-shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-3 text-xs font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors hover:from-cyan-500/30 hover:to-cyan-600/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPending ? (
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400" />
                    ) : pendingLink ? (
                      <RefreshCcw className="h-3 w-3" />
                    ) : (
                      <Mail className="h-3 w-3" />
                    )}
                    {pendingLink ? "Regenerate" : "Generate Link"}
                  </button>
                </div>

                {pendingLink && (
                  <div className="flex items-center gap-2 border-t border-zinc-800/60 bg-amber-500/[0.04] px-4 py-2.5">
                    <Link2 className="h-3.5 w-3.5 flex-shrink-0 text-amber-400" />
                    <CopyableText
                      value={pendingLink}
                      label="Count link"
                      className="flex-1 truncate font-mono text-xs text-amber-300"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
