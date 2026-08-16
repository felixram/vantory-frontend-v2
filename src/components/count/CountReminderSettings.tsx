"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { Calendar, Check, Clock, Globe, Link2, Mail, User, Users } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Combobox } from "@/components/products/Combobox";
import { CopyableText } from "@/components/ui/copyable-text";
import { cn } from "@/lib/utils";

interface CountReminderSettingsProps {
  /** Locations this user is allowed to manage — already scoped server-side (MANAGER gets just their own). */
  locations: { id: string; name: string }[];
  /** ADMIN can switch between locations; MANAGER is locked to their own. */
  isAdmin: boolean;
  /** MANAGER's own location — ignored when isAdmin is true. */
  defaultLocationId: string | null;
}

const DAY_OPTIONS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const COMMON_TIMEZONES = [
  { value: "America/New_York", label: "Eastern (ET)" },
  { value: "America/Chicago", label: "Central (CT)" },
  { value: "America/Denver", label: "Mountain (MT)" },
  { value: "America/Los_Angeles", label: "Pacific (PT)" },
  { value: "America/Phoenix", label: "Arizona (no DST)" },
  { value: "UTC", label: "UTC" },
  { value: "Europe/London", label: "London (GMT/BST)" },
  { value: "Europe/Paris", label: "Paris (CET/CEST)" },
  { value: "Europe/Berlin", label: "Berlin (CET/CEST)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)" },
  { value: "Asia/Shanghai", label: "Shanghai (CST)" },
  { value: "Australia/Sydney", label: "Sydney (AEST/AEDT)" },
];

/** Weekly count-reminder configuration for a single location: schedule, designated counter, send-now. */
export function CountReminderSettings({ locations, isAdmin, defaultLocationId }: CountReminderSettingsProps) {
  const [selectedLocationId, setSelectedLocationId] = useState(isAdmin ? "" : (defaultLocationId ?? ""));
  const locationId = isAdmin ? selectedLocationId : (defaultLocationId ?? "");

  const { data: location, isLoading: isLoadingLocation } = trpc.location.getById.useQuery(
    { id: locationId },
    { enabled: !!locationId, refetchOnWindowFocus: false }
  );
  const { data: usersData, isLoading: isLoadingUsers } = trpc.user.getAll.useQuery(
    { role: "USER", status: "ACTIVE", location_id: locationId, limit: 1000 },
    { enabled: !!locationId, refetchOnWindowFocus: false }
  );
  const users = usersData?.results ?? [];

  const isLoading = isLoadingLocation || isLoadingUsers;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-zinc-500">Configure the weekly count reminder for a location.</p>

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
          <p className="text-sm text-zinc-500">Select a location to configure its reminder.</p>
        </div>
      )}

      {locationId && isLoading && (
        <div className="flex h-40 items-center justify-center rounded-xl border border-zinc-800/60 bg-zinc-900/20">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-cyan-400" />
        </div>
      )}

      {locationId && !isLoading && location && (
        <LocationReminderEditor key={locationId} locationId={locationId} location={location} users={users ?? []} />
      )}
    </div>
  );
}

interface LocationReminderEditorProps {
  locationId: string;
  location: {
    count_reminder_enabled: boolean | null;
    count_reminder_day: number | null;
    count_reminder_time: string | null;
    count_reminder_tz: string | null;
    count_designated_user_id: string | null;
    last_reminder_sent_at: string | Date | null;
  };
  users: { id: string; name: string; lastName: string; email: string }[];
}

function LocationReminderEditor({ locationId, location, users }: LocationReminderEditorProps) {
  const utils = trpc.useUtils();

  const [scheduleEnabled, setScheduleEnabled] = useState(location.count_reminder_enabled ?? false);
  const [scheduleDay, setScheduleDay] = useState(location.count_reminder_day ?? 1);
  const [scheduleTime, setScheduleTime] = useState(location.count_reminder_time ?? "08:00");
  const [scheduleTz, setScheduleTz] = useState(location.count_reminder_tz ?? "UTC");
  const [designatedUserId, setDesignatedUserId] = useState<string | null>(location.count_designated_user_id ?? null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  const invalidateLocation = useCallback(() => {
    utils.location.getById.invalidate({ id: locationId });
    utils.location.getAll.invalidate();
  }, [utils, locationId]);

  const updateMutation = trpc.location.update.useMutation({
    onError: (err) => toast.error(err.message || "Failed to save"),
  });

  const generateMutation = trpc.inventoryCount.generateMagicLink.useMutation({
    onSuccess: (data) => {
      const user = users.find((u) => u.id === data.userId);
      const name = user ? `${user.name} ${user.lastName}`.trim() : "user";
      if (data.emailSent) {
        toast.success(`Count link emailed to ${name}`);
        setCopiedLink(null);
      } else {
        setCopiedLink(data.magicLink);
        toast.success(`Link generated for ${name} — copy it below`);
      }
    },
    onError: (err) => toast.error(err.message || "Failed to generate count link"),
  });

  const handleSaveSchedule = useCallback(
    (enabledOverride?: boolean) => {
      const enabled = enabledOverride ?? scheduleEnabled;
      updateMutation.mutate(
        {
          id: locationId,
          count_reminder_enabled: enabled,
          count_reminder_day: enabled ? scheduleDay : undefined,
          count_reminder_time: enabled ? scheduleTime : undefined,
          count_reminder_tz: enabled ? scheduleTz : undefined,
        },
        {
          onSuccess: () => {
            toast.success(enabled ? "Reminder schedule saved" : "Automatic reminder disabled");
            invalidateLocation();
          },
        }
      );
    },
    [locationId, scheduleEnabled, scheduleDay, scheduleTime, scheduleTz, updateMutation, invalidateLocation]
  );

  const handleToggleEnabled = useCallback(() => {
    const next = !scheduleEnabled;
    setScheduleEnabled(next);
    // Flipping the switch persists immediately — otherwise disabling would
    // hide the Save button along with the schedule fields, leaving no way
    // to ever actually save "disabled" back to the server.
    handleSaveSchedule(next);
  }, [scheduleEnabled, handleSaveSchedule]);

  const handleSetDesignated = useCallback(
    (userId: string) => {
      const next = userId === designatedUserId ? null : userId;
      updateMutation.mutate(
        { id: locationId, count_designated_user_id: next },
        {
          onSuccess: () => {
            setDesignatedUserId(next);
            toast.success(next ? "Designated counter updated" : "Designated counter cleared");
            invalidateLocation();
          },
        }
      );
    },
    [designatedUserId, locationId, updateMutation, invalidateLocation]
  );

  const handleSendNow = useCallback(() => {
    if (!designatedUserId) return;
    generateMutation.mutate({ userId: designatedUserId });
  }, [designatedUserId, generateMutation]);

  const designatedUser = users.find((u) => u.id === designatedUserId);

  const lastSentLabel = useMemo(() => {
    if (!location.last_reminder_sent_at) return null;
    return new Date(location.last_reminder_sent_at).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }, [location.last_reminder_sent_at]);

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800/60 bg-zinc-900/20">
      {/* Send Now */}
      <div className="flex items-center justify-between gap-3 border-b border-zinc-800/60 bg-zinc-900/40 px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">Send now</p>
          {designatedUser ? (
            <p className="mt-0.5 truncate text-xs text-zinc-500">
              To {designatedUser.name} {designatedUser.lastName}
              {lastSentLabel && <span className="text-zinc-600"> — last sent {lastSentLabel}</span>}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-zinc-600">Select a counter below first</p>
          )}
        </div>

        <button
          type="button"
          onClick={handleSendNow}
          disabled={!designatedUserId || generateMutation.isPending}
          className="flex h-8 flex-shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-3 text-xs font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors hover:from-cyan-500/30 hover:to-cyan-600/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generateMutation.isPending ? (
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400" />
          ) : (
            <Mail className="h-3 w-3" />
          )}
          Send Count Link
        </button>
      </div>

      {copiedLink && (
        <div className="flex items-center gap-2 border-b border-zinc-800/60 bg-amber-500/[0.04] px-5 py-2.5">
          <Link2 className="h-3.5 w-3.5 flex-shrink-0 text-amber-400" />
          <CopyableText value={copiedLink} label="Count link" className="flex-1 truncate font-mono text-xs text-amber-300" />
        </div>
      )}

      <div className="space-y-5 p-5">
        {/* Schedule config */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-zinc-500" />
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">Automatic Reminder</span>
            </div>
            <button
              type="button"
              onClick={handleToggleEnabled}
              disabled={updateMutation.isPending}
              role="switch"
              aria-checked={scheduleEnabled}
              className={cn(
                "relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
                scheduleEnabled ? "bg-cyan-500" : "bg-zinc-700"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                  scheduleEnabled ? "translate-x-4" : "translate-x-0"
                )}
              />
            </button>
          </div>

          {scheduleEnabled ? (
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex min-w-[130px] flex-col gap-1">
                <label className="flex items-center gap-1 text-xs text-zinc-500">
                  <Calendar className="h-3 w-3" /> Day
                </label>
                <select
                  value={scheduleDay}
                  onChange={(e) => setScheduleDay(parseInt(e.target.value, 10))}
                  className="h-8 rounded-lg border border-zinc-700 bg-zinc-900 px-2 text-xs text-zinc-200 focus:border-cyan-500/50 focus:outline-none"
                >
                  {DAY_OPTIONS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="flex items-center gap-1 text-xs text-zinc-500">
                  <Clock className="h-3 w-3" /> Time
                </label>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="h-8 w-28 rounded-lg border border-zinc-700 bg-zinc-900 px-2 text-xs text-zinc-200 focus:border-cyan-500/50 focus:outline-none"
                />
              </div>

              <div className="flex min-w-[180px] flex-col gap-1">
                <label className="flex items-center gap-1 text-xs text-zinc-500">
                  <Globe className="h-3 w-3" /> Timezone
                </label>
                <select
                  value={scheduleTz}
                  onChange={(e) => setScheduleTz(e.target.value)}
                  className="h-8 rounded-lg border border-zinc-700 bg-zinc-900 px-2 text-xs text-zinc-200 focus:border-cyan-500/50 focus:outline-none"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => handleSaveSchedule()}
                disabled={updateMutation.isPending}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-zinc-700 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updateMutation.isPending ? (
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  "Save"
                )}
              </button>
            </div>
          ) : (
            <p className="text-xs text-zinc-600">Enable to send automatic weekly reminders.</p>
          )}
        </div>

        <div className="border-t border-zinc-800/60" />

        {/* Designated counter */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <User className="h-3.5 w-3.5 text-zinc-500" />
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">Designated Counter</span>
          </div>

          {users.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-zinc-800/60 bg-zinc-900/20 p-8 text-center">
              <Users className="h-6 w-6 text-zinc-700" />
              <p className="text-sm text-zinc-500">No active USER-role staff at this location.</p>
            </div>
          )}

          <div className="space-y-2">
            {users.map((user) => {
              const isDesignated = user.id === designatedUserId;
              const initials = `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
              const fullName = `${user.name} ${user.lastName}`.trim();

              return (
                <div
                  key={user.id}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors",
                    isDesignated
                      ? "border-cyan-500/30 bg-cyan-500/[0.06]"
                      : "border-zinc-800/60 bg-zinc-900/30 hover:border-zinc-700/60"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-semibold ring-2",
                      isDesignated
                        ? "bg-cyan-500/20 text-cyan-300 ring-cyan-500/30"
                        : "bg-zinc-800 text-zinc-300 ring-zinc-700/50"
                    )}
                  >
                    {initials}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate text-sm font-medium", isDesignated ? "text-cyan-100" : "text-white")}>
                      {fullName}
                    </p>
                    <p className="truncate text-xs text-zinc-500">{user.email}</p>
                  </div>

                  {isDesignated ? (
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 rounded-full bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-400">
                        <Check className="h-3 w-3" />
                        Designated
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSetDesignated(user.id)}
                        disabled={updateMutation.isPending}
                        className="rounded-lg px-2 py-1 text-xs text-zinc-500 transition-colors hover:text-zinc-300 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Clear
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetDesignated(user.id)}
                      disabled={updateMutation.isPending}
                      className="rounded-lg border border-zinc-700 bg-transparent px-2 py-1 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Set as counter
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
