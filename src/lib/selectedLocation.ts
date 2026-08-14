import "server-only";
import { cookies } from "next/headers";

// Must match LOCATION_COOKIE in src/hooks/useSelectedLocation.tsx.
const LOCATION_COOKIE = "selected_location_id";

/**
 * Server-side read of the sidebar's location lock (LocationSwitcher /
 * useSelectedLocation). null means "All Locations" — no filter applied.
 *
 * This only reflects what the sidebar says; it does not itself enforce
 * access control. MANAGER/USER are still hard-scoped to their own location
 * server-side via getLocationFilter regardless of this cookie's value — for
 * ADMIN, the id returned here is meant to flow into the same location_id
 * input every scoped list procedure already accepts.
 */
export async function getSelectedLocationId(): Promise<string | null> {
  const value = (await cookies()).get(LOCATION_COOKIE)?.value;
  return value && value !== "all" ? value : null;
}
