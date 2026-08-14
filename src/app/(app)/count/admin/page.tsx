import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { ClipboardCheck, ShieldAlert } from "lucide-react";
import { createServerTrpc } from "@/lib/trpc-server";
import { getSelectedLocationId } from "@/lib/selectedLocation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// No searchParams/dynamic route segment on this page to implicitly signal
// per-request rendering (unlike every sibling page in this feature), so
// Next tries to statically prerender it and fails on cookies() access
// inside createServerTrpc() — force dynamic explicitly instead.
export const dynamic = "force-dynamic";
import { CountSortOrderBuilder } from "@/components/count/CountSortOrderBuilder";
import { CountReminderSettings } from "@/components/count/CountReminderSettings";

const ELEVATED_ROLES = new Set(["ADMIN", "MANAGER"]);

/**
 * Admin landing page for the weekly cycle-count feature: set the physical
 * walk-through order products get counted in per location, and generate
 * one-off magic-link count invitations for USER-role staff. Both live
 * behind one Tabs shell since they share the same location-scoping rules
 * (ADMIN picks any location, MANAGER is locked to their own) and there's
 * no other nav entry point being built for this in this task.
 *
 * Auth redirect to /login is handled by the (app) layout already; this
 * page only needs to gate the ADMIN/MANAGER-only feature itself, same
 * shape as ProductDetailPage's isElevated check.
 */
export default async function CountAdminPage() {
  const trpc = createServerTrpc();

  let currentUser;
  try {
    currentUser = await trpc.auth.current.query();
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/login");
    }
    throw error;
  }

  const isElevated = ELEVATED_ROLES.has(currentUser.role);

  if (!isElevated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <ShieldAlert className="h-10 w-10 text-zinc-700" />
        <p className="text-sm text-zinc-400">You don&apos;t have permission to access this page.</p>
      </div>
    );
  }

  const isAdmin = currentUser.role === "ADMIN";
  const lockedLocationId = await getSelectedLocationId();

  const { results } = await trpc.location.getAll.query({ limit: 1000, columns: ["id", "name"] });
  const allLocations = results as { id: string; name: string }[];
  const locations = isAdmin
    ? lockedLocationId
      ? allLocations.filter((l) => l.id === lockedLocationId)
      : allLocations
    : allLocations.filter((l) => l.id === currentUser.location_id);

  // An ADMIN with a sidebar lock gets treated exactly like a MANAGER here —
  // `locations` above already narrows to the one locked option, so reusing
  // the existing MANAGER-locked code path (isAdmin: false + defaultLocationId)
  // in both child components gives the same locked-badge UI for free.
  const treatAsLocked = isAdmin && !!lockedLocationId;
  const effectiveIsAdmin = isAdmin && !treatAsLocked;
  const effectiveDefaultLocationId = treatAsLocked ? lockedLocationId : currentUser.location_id;

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <ClipboardCheck className="h-5 w-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Inventory Count</h1>
          <p className="text-sm text-zinc-500">Set the count order per location and send count links to staff</p>
        </div>
      </div>

      <Tabs defaultValue="sort-order">
        <TabsList className="w-full max-w-md sm:w-auto">
          <TabsTrigger value="sort-order">Count Order</TabsTrigger>
          <TabsTrigger value="reminders">Reminders</TabsTrigger>
        </TabsList>

        <TabsContent value="sort-order" className="pt-6">
          <CountSortOrderBuilder
            locations={locations}
            isAdmin={effectiveIsAdmin}
            defaultLocationId={effectiveDefaultLocationId}
          />
        </TabsContent>

        <TabsContent value="reminders" className="pt-6">
          <CountReminderSettings
            locations={locations}
            isAdmin={effectiveIsAdmin}
            defaultLocationId={effectiveDefaultLocationId}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
