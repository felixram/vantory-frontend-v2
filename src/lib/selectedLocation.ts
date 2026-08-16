import "server-only";
import { cookies } from "next/headers";
import { TRPCClientError } from "@trpc/client";
import { createServerTrpc } from "@/lib/trpc-server";

// Must match LOCATION_COOKIE in src/hooks/useSelectedLocation.tsx.
const LOCATION_COOKIE = "selected_location_id";
const LOCKED_ROLES = new Set(["MANAGER", "USER"]);

/**
 * Server-side read of the sidebar's location lock (LocationSwitcher /
 * useSelectedLocation). null means "All Locations" — no filter applied.
 *
 * MANAGER/USER don't actually go through the cookie at all: useSelectedLocation.tsx's
 * setSelectedLocationId is a no-op for locked roles (they can't change it),
 * so the cookie is never written for them in the first place — it might be
 * empty, or a stale leftover from a previous ADMIN session on the same
 * browser. Resolving the current user here directly and short-circuiting to
 * their own location_id avoids trusting a cookie that was never meant to
 * carry their lock, and fixes list pages otherwise showing a free "All
 * Locations" picker to someone who is actually hard-scoped.
 *
 * This still only reflects what the sidebar/account says; it does not
 * itself enforce access control. MANAGER/USER are independently hard-scoped
 * server-side via getLocationFilter regardless of this value — for ADMIN,
 * the id returned here is meant to flow into the same location_id input
 * every scoped list procedure already accepts.
 */
export async function getSelectedLocationId(): Promise<string | null> {
  try {
    const currentUser = await createServerTrpc().auth.current.query();
    if (LOCKED_ROLES.has(currentUser.role)) {
      return currentUser.location_id ?? null;
    }
  } catch {
    // Unauthenticated or the call failed for some other reason — fall
    // through to the cookie-only behavior below (matches the previous,
    // ADMIN-only-relevant path when there's no resolvable current user).
  }

  const value = (await cookies()).get(LOCATION_COOKIE)?.value;
  if (!value || value === "all") return null;

  // The cookie isn't tenant-scoped — a browser that previously had a
  // location selected in a different tenant (switching Clerk orgs, or a
  // stale cookie from before this tenant existed) would otherwise carry
  // that id straight through to every page's location.getById call, which
  // 404s there uncaught and crashes the page. Validate it belongs to the
  // current tenant here once, instead of every one of the ~10 call sites
  // needing to defend against it themselves.
  try {
    await createServerTrpc().location.getById.query({ id: value });
    return value;
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      return null;
    }
    throw error;
  }
}
