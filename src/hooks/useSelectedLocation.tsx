"use client";

import { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./useAuth";
import { useLocations, type Location } from "./useLocations";
import { getCookie, setCookie } from "@/lib/utils";

const LOCATION_COOKIE = "selected_location_id";
const LOCKED_ROLES = new Set(["MANAGER", "USER"]);

interface SelectedLocationContextValue {
  selectedLocationId: string | null; // null = "All Locations"
  isAll: boolean;
  isLocked: boolean;
  currentLocationName: string;
  locations: Location[];
  isReady: boolean;
  setSelectedLocationId: (id: string | null) => void;
}

const SelectedLocationContext = createContext<SelectedLocationContextValue | null>(null);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { locations, isLoading: locationsLoading } = useLocations();

  const [adminSelection, setAdminSelection] = useState<string | null>(() => {
    const cookieVal = getCookie(LOCATION_COOKIE);
    return cookieVal && cookieVal !== "all" ? cookieVal : null;
  });

  const isReady = !authLoading && !locationsLoading && !!user;
  const isLocked = !!user?.role && LOCKED_ROLES.has(user.role);

  // A cookie referencing a deleted/unknown location is treated as "All"
  // (derived at render time, never written back — the next explicit pick
  // or a future reload with a valid id will settle it naturally).
  const adminSelectionIsValid =
    adminSelection === null || locationsLoading || locations.some((loc) => loc.id === adminSelection);

  const selectedLocationId = isLocked
    ? (user?.location_id ?? null)
    : adminSelectionIsValid
      ? adminSelection
      : null;

  function setSelectedLocationId(id: string | null) {
    if (isLocked) return;
    setAdminSelection(id);
    setCookie(LOCATION_COOKIE, id ?? "all");
    // Every list page reads this cookie server-side (getSelectedLocationId) —
    // without a refresh, an already-rendered Server Component has no way to
    // know the cookie changed until the next real navigation.
    router.refresh();
  }

  const currentLocationName = selectedLocationId
    ? locations.find((loc) => loc.id === selectedLocationId)?.name ?? ""
    : "All Locations";

  return (
    <SelectedLocationContext.Provider
      value={{
        selectedLocationId,
        isAll: selectedLocationId === null,
        isLocked,
        currentLocationName,
        locations,
        isReady,
        setSelectedLocationId,
      }}
    >
      {children}
    </SelectedLocationContext.Provider>
  );
}

export function useSelectedLocation() {
  const ctx = useContext(SelectedLocationContext);
  if (!ctx) throw new Error("useSelectedLocation must be used within a LocationProvider");
  return ctx;
}
