import { useCallback, useState } from "react";
import { useAuth as useClerkAuth, useClerk } from "@clerk/nextjs";
import { trpc } from "@/lib/trpc";

const ELEVATED_ROLES = new Set(["ADMIN", "MANAGER"]);

// Identity/session are Clerk's now — this hook keeps the same return shape
// the rest of the app already consumes, so Sidebar/useSelectedLocation/etc.
// didn't need to change. isLoaded/isSignedIn come from Clerk (instant, no
// network wait); the merged user object (role/location_id/status/
// tenantName/isDemoTenant) still comes from trpc.auth.current.
export function useAuth() {
  const { isLoaded } = useClerkAuth();
  const { signOut } = useClerk();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Only gated on Clerk finishing its own hydration (avoids firing once just
  // to be replaced moments later) — NOT on isSignedIn. The inventory-count
  // magic-link flow (count-entry/page.tsx) authenticates via a separate,
  // Clerk-independent cookie that resolveAuthContext.ts also accepts, so
  // this query must still fire for a Clerk-"signed out" visitor too.
  const {
    data: user,
    isLoading: isUserLoading,
    isError,
  } = trpc.auth.current.useQuery(undefined, {
    enabled: !!isLoaded,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const logout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
    } finally {
      setIsLoggingOut(false);
    }
  }, [signOut]);

  // Not gated on isSignedIn either, for the same magic-link reason as above —
  // a resolved `user` object is what actually defines "authenticated" here,
  // regardless of which of the two mechanisms produced it.
  const isLoading = !isLoaded || isUserLoading;

  return {
    user,
    isLoading,
    isAuthenticated: !isError && !!user,
    logout,
    isLoggingOut,
    isAdmin: user?.role === "ADMIN",
    isElevated: !!user?.role && ELEVATED_ROLES.has(user.role),
  };
}
