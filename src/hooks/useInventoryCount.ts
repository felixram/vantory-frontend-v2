"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import {
  saveSession,
  saveEntries,
  getEntriesForSession,
  updateEntryCount,
  updateEntryPartialFlag,
  getDirtyEntries,
  markEntriesSynced,
  clearSessionData,
  type LocalEntry,
  type LocalSession,
} from "@/lib/inventoryCountDB";

export type SyncStatus = "idle" | "syncing" | "saved" | "offline" | "error";

export function useInventoryCount(locationId?: string) {
  const [session, setSession] = useState<LocalSession | null>(null);
  const [entries, setEntries] = useState<LocalEntry[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [pendingCount, setPendingCount] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);
  const [completedThisWeek, setCompletedThisWeek] = useState(false);
  const [completedWeekId, setCompletedWeekId] = useState<string | null>(null);
  const [completedSessionId, setCompletedSessionId] = useState<string | null>(null);
  const [completedLocationId, setCompletedLocationId] = useState<string | null>(null);
  const [suggestedPOsCreated, setSuggestedPOsCreated] = useState(false);
  // "PENDING_REVIEW" (submitted, stock not touched yet) vs "COMPLETED"
  // (a manager approved it — stock updated, suggested POs now queryable).
  // getSuggestedPOs rejects anything that isn't COMPLETED, so the UI needs
  // this distinction to avoid offering a "Review Suggested POs" action that
  // errors until a manager actually reviews the count.
  const [completedStatus, setCompletedStatus] = useState<string | null>(null);
  // Rejection banner state — shown once after a manager sends a session
  // back for recount; not persisted, only relevant for this page load.
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);

  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOnlineRef = useRef(typeof navigator !== "undefined" ? navigator.onLine : true);
  const sessionRef = useRef<LocalSession | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const utils = trpc.useUtils();

  const getActiveSessionQuery = trpc.inventoryCount.getActiveSession.useQuery(
    { location_id: locationId },
    { refetchOnWindowFocus: false, refetchOnMount: "always", staleTime: 0, retry: false },
  );

  const startSessionMutation = trpc.inventoryCount.startSession.useMutation();
  const bulkUpdateMutation = trpc.inventoryCount.bulkUpdateEntries.useMutation();
  const completeSessionMutation = trpc.inventoryCount.completeSession.useMutation();

  // Fetch saved sort order for the active session's location
  const sortOrderQuery = trpc.inventoryCount.getCountSortOrder.useQuery(
    { location_id: session?.location_id ?? "" },
    { enabled: !!session?.location_id, refetchOnWindowFocus: false, staleTime: 5 * 60 * 1000 },
  );

  // Map server entries to LocalEntry shape
  function mapToLocalEntries(
    serverEntries: Array<{
      id: string;
      session_id: string;
      stock_id: string;
      product_id: string;
      expected_qty: number;
      counted_qty: number | null;
      unit?: string | null;
      is_partial?: boolean;
      last_synced_at: Date | string | null;
      product: {
        name: string;
        sku: string | null;
        unit?: string[];
        defaultUnit?: string | null;
        category: { id: string; name: string } | null;
        unitConversions?: Array<{ unit_name: string; conversion_factor: number; is_base_unit: boolean }>;
      } | null;
    }>,
  ): LocalEntry[] {
    return serverEntries.map((e) => ({
      id: e.id,
      session_id: e.session_id,
      stock_id: e.stock_id,
      product_id: e.product_id,
      expected_qty: e.expected_qty,
      counted_qty: e.counted_qty ?? null,
      product_name: e.product?.name ?? "Unknown Product",
      product_sku: e.product?.sku ?? null,
      category_name: e.product?.category?.name ?? null,
      category_id: e.product?.category?.id ?? null,
      unit: e.unit ?? e.product?.defaultUnit ?? e.product?.unit?.[0] ?? null,
      available_units: e.product?.unit ?? [],
      unit_conversions: e.product?.unitConversions ?? undefined,
      is_partial: e.is_partial ?? false,
      dirty: false,
      last_synced_at: e.last_synced_at ? new Date(e.last_synced_at).toISOString() : null,
    }));
  }

  // Hydrate from server response, merging with local dirty state
  const hydrateFromServer = useCallback(
    async (serverData: {
      session: {
        id: string;
        week_identifier: string;
        location_id: string;
        status: string;
        createdAt: Date | string;
        rejected_at?: Date | string | null;
        rejection_reason?: string | null;
      };
      entries: Array<{
        id: string;
        session_id: string;
        stock_id: string;
        product_id: string;
        expected_qty: number;
        counted_qty: number | null;
        is_partial?: boolean;
        last_synced_at: Date | string | null;
        product: {
          name: string;
          sku: string | null;
          category: { id: string; name: string } | null;
        } | null;
      }>;
    }) => {
      const { session: serverSession, entries: serverEntries } = serverData;

      const serverLocalEntries = mapToLocalEntries(serverEntries);
      const existingLocal = await getEntriesForSession(serverSession.id);

      // Merge: local dirty values win over server values
      const mergedEntries = serverLocalEntries.map((serverEntry) => {
        const localEntry = existingLocal.find((l) => l.id === serverEntry.id);
        if (localEntry?.dirty) return localEntry;
        return serverEntry;
      });

      const localSession: LocalSession = {
        id: serverSession.id,
        week_identifier: serverSession.week_identifier,
        location_id: serverSession.location_id,
        status: serverSession.status as "ACTIVE" | "COMPLETED",
        created_at: new Date(serverSession.createdAt).toISOString(),
      };

      await saveSession(localSession);
      await saveEntries(mergedEntries);

      setSession(localSession);
      setEntries(mergedEntries);
      setRejectionReason(serverSession.rejected_at ? (serverSession.rejection_reason ?? null) : null);

      const dirty = mergedEntries.filter((e) => e.dirty);
      setPendingCount(dirty.length);
    },
    [],
  );

  // Hydrate whenever fresh session data arrives — not just once on first
  // mount. This used to gate on a one-shot `isHydrated` flag, so a
  // background refetch (staleTime:0 + refetchOnMount:"always" picking up a
  // status change — e.g. a manager approving or rejecting this count while
  // the page stayed mounted) never made it into local state: the UI would
  // freeze on whatever was true at first load. React Query's structural
  // sharing means `data` only gets a new reference when the content
  // actually changed, so re-running this on every `data` change can't loop.
  useEffect(() => {
    if (getActiveSessionQuery.isLoading) return;

    const data = getActiveSessionQuery.data;

    const hydrate = async () => {
      if (data) {
        if (data.completedThisWeek) {
          setCompletedThisWeek(true);
          setCompletedWeekId(data.session.week_identifier);
          setCompletedSessionId(data.session.id);
          setCompletedLocationId(data.session.location_id);
          setCompletedStatus(data.session.status);
          setSuggestedPOsCreated(!!(data.session as { suggested_pos_created_at?: unknown }).suggested_pos_created_at);
        } else {
          // Reset in case a previous fetch had this session as completed
          // (e.g. a manager just rejected it, reopening it as ACTIVE).
          setCompletedThisWeek(false);
          setCompletedWeekId(null);
          await hydrateFromServer(data as Parameters<typeof hydrateFromServer>[0]);
        }
      } else {
        setSession(null);
        setEntries([]);
        setCompletedThisWeek(false);
        setCompletedWeekId(null);
      }
      setIsInitializing(false);
    };

    hydrate();
  }, [getActiveSessionQuery.data, getActiveSessionQuery.isLoading, hydrateFromServer]);

  // Flush dirty entries to server
  const flushDirtyEntries = useCallback(async () => {
    const currentSession = sessionRef.current;
    if (!currentSession || !isOnlineRef.current) return;

    const dirty = await getDirtyEntries(currentSession.id);
    // bulkUpdateEntries requires a concrete counted_qty per row — an entry
    // marked dirty with counted_qty still null has nothing valid to send
    // yet (shouldn't happen via the UI today, since the partial toggle only
    // shows once something's been counted, but don't silently drop it if
    // it ever does: leave it dirty rather than mark it synced).
    const sendable = dirty.filter((e) => e.counted_qty !== null);
    if (sendable.length === 0) return;

    setSyncStatus("syncing");
    try {
      const result = await bulkUpdateMutation.mutateAsync({
        session_id: currentSession.id,
        updates: sendable.map((e) => ({
          entry_id: e.id,
          counted_qty: e.counted_qty!,
          unit: e.unit ?? undefined,
          is_partial: e.is_partial,
        })),
      });
      const syncedAtStr = new Date(result.syncedAt).toISOString();
      await markEntriesSynced(
        sendable.map((e) => e.id),
        syncedAtStr,
      );
      setSyncStatus("saved");
      setPendingCount(dirty.length - sendable.length);
    } catch {
      setSyncStatus("error");
    }
  }, [bulkUpdateMutation]);

  // Debounced sync: fires 5 seconds after last tap
  const scheduleSyncDebounced = useCallback(() => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      flushDirtyEntries();
    }, 5000);
  }, [flushDirtyEntries]);

  // Online/offline event listeners
  useEffect(() => {
    const handleOnline = () => {
      isOnlineRef.current = true;
      flushDirtyEntries();
    };
    const handleOffline = () => {
      isOnlineRef.current = false;
      setSyncStatus("offline");
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [flushDirtyEntries]);

  // Tap a +/- button: update local state immediately, schedule sync
  const countItem = useCallback(
    async (entryId: string, newQty: number, unit: string | null) => {
      await updateEntryCount(entryId, newQty, unit);

      setEntries((prev) =>
        prev.map((e) => (e.id === entryId ? { ...e, counted_qty: newQty, unit, dirty: true } : e)),
      );

      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(50);
      }

      const currentSession = sessionRef.current;
      if (currentSession) {
        const dirty = await getDirtyEntries(currentSession.id);
        setPendingCount(dirty.length);
      }

      setSyncStatus(isOnlineRef.current ? "idle" : "offline");
      scheduleSyncDebounced();
    },
    [scheduleSyncDebounced],
  );

  // "Not done yet" / "Mark fully counted" toggle — a pure tap, no typing.
  // Only meaningful once the card already has a provisional number; the UI
  // only shows it then, but nothing here enforces that.
  const setPartialFlag = useCallback(
    async (entryId: string, isPartial: boolean) => {
      await updateEntryPartialFlag(entryId, isPartial);
      setEntries((prev) => prev.map((e) => (e.id === entryId ? { ...e, is_partial: isPartial, dirty: true } : e)));

      const currentSession = sessionRef.current;
      if (currentSession) {
        const dirty = await getDirtyEntries(currentSession.id);
        setPendingCount(dirty.length);
      }

      setSyncStatus(isOnlineRef.current ? "idle" : "offline");
      scheduleSyncDebounced();
    },
    [scheduleSyncDebounced],
  );

  // Start a new count session
  const startNewSession = useCallback(async () => {
    const result = await startSessionMutation.mutateAsync({ location_id: locationId });
    await hydrateFromServer(result as Parameters<typeof hydrateFromServer>[0]);
    await utils.inventoryCount.getActiveSession.invalidate();
  }, [startSessionMutation, hydrateFromServer, utils.inventoryCount.getActiveSession, locationId]);

  // Complete the count: flush then finalize
  const completeCount = useCallback(async () => {
    const currentSession = sessionRef.current;
    if (!currentSession) return;

    if (isOnlineRef.current) {
      await flushDirtyEntries();
    }

    const result = await completeSessionMutation.mutateAsync({
      session_id: currentSession.id,
    });

    await clearSessionData(currentSession.id);
    setSession(null);
    setEntries([]);
    setSyncStatus("idle");
    setPendingCount(0);
    setCompletedThisWeek(true);
    setCompletedWeekId(currentSession.week_identifier);
    setCompletedSessionId(currentSession.id);
    setCompletedLocationId(currentSession.location_id);
    // Elevated users (MANAGER/ADMIN) skip review entirely and land straight
    // on COMPLETED; regular USERs still go to PENDING_REVIEW. The backend
    // tells us which happened rather than us assuming one outcome.
    setCompletedStatus(result.status);

    return result;
  }, [flushDirtyEntries, completeSessionMutation]);

  // Retry sync after error
  const retrySync = useCallback(() => {
    flushDirtyEntries();
  }, [flushDirtyEntries]);

  // Refetch session from server (e.g. when returning to the page)
  const refetchSession = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return { refreshed: false, offline: true };
    }
    try {
      const data = await utils.inventoryCount.getActiveSession.fetch(
        { location_id: locationId },
        { staleTime: 0 },
      );
      if (data) {
        if (data.completedThisWeek) {
          setCompletedThisWeek(true);
          setCompletedWeekId(data.session.week_identifier);
          setCompletedSessionId(data.session.id);
          setCompletedLocationId(data.session.location_id);
          setCompletedStatus(data.session.status);
          setSuggestedPOsCreated(!!(data.session as { suggested_pos_created_at?: unknown }).suggested_pos_created_at);
          setSession(null);
          setEntries([]);
        } else {
          await hydrateFromServer(data as Parameters<typeof hydrateFromServer>[0]);
          setCompletedThisWeek(false);
          setCompletedWeekId(null);
        }
      } else {
        setSession(null);
        setEntries([]);
        setCompletedThisWeek(false);
        setCompletedWeekId(null);
      }
      return { refreshed: true, offline: false };
    } catch {
      return { refreshed: false, offline: false };
    }
  }, [utils.inventoryCount.getActiveSession, locationId, hydrateFromServer]);

  // Group entries by category for the tally UI, applying saved sort order
  const entriesByCategory = useMemo(() => {
    const map = new Map<string, LocalEntry[]>();
    for (const entry of entries) {
      const cat = entry.category_name ?? "Uncategorized";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(entry);
    }

    const sortOrder = sortOrderQuery.data;
    if (!sortOrder || sortOrder.length === 0) return map;

    const catSortMap = new Map<string, number>();
    const prodSortMap = new Map<string, number>();
    for (const row of sortOrder) {
      if (!row.product_id) {
        catSortMap.set(row.category_id, row.sort_order);
      } else {
        prodSortMap.set(row.product_id, row.sort_order);
      }
    }

    for (const [, catEntries] of map) {
      catEntries.sort((a, b) => {
        const aOrder = prodSortMap.get(a.product_id) ?? Infinity;
        const bOrder = prodSortMap.get(b.product_id) ?? Infinity;
        return aOrder - bOrder;
      });
    }

    const catNameToId = new Map<string, string>();
    for (const entry of entries) {
      if (entry.category_id && entry.category_name) {
        catNameToId.set(entry.category_name, entry.category_id);
      }
    }

    const sortedMap = new Map<string, LocalEntry[]>();
    const sortedCategories = [...map.keys()].sort((a, b) => {
      const aId = catNameToId.get(a);
      const bId = catNameToId.get(b);
      const aOrder = aId ? (catSortMap.get(aId) ?? Infinity) : Infinity;
      const bOrder = bId ? (catSortMap.get(bId) ?? Infinity) : Infinity;
      return aOrder - bOrder;
    });
    for (const cat of sortedCategories) {
      sortedMap.set(cat, map.get(cat)!);
    }

    return sortedMap;
  }, [entries, sortOrderQuery.data]);

  const progressByCategory = useMemo(() => {
    const map = new Map<string, { counted: number; total: number }>();
    for (const [cat, catEntries] of entriesByCategory) {
      map.set(cat, {
        // A partial item isn't "done" yet even though it has a provisional
        // counted_qty — don't let it read as complete in the category nav.
        counted: catEntries.filter((e) => e.counted_qty !== null && !e.is_partial).length,
        total: catEntries.length,
      });
    }
    return map;
  }, [entriesByCategory]);

  const totalCounted = useMemo(
    () => entries.filter((e) => e.counted_qty !== null && !e.is_partial).length,
    [entries],
  );

  const partialEntries = useMemo(() => entries.filter((e) => e.is_partial), [entries]);

  const allCounted = useMemo(
    () => totalCounted === entries.length && entries.length > 0,
    [totalCounted, entries.length],
  );

  return {
    session,
    entries,
    entriesByCategory,
    progressByCategory,
    totalCounted,
    totalItems: entries.length,
    allCounted,
    partialEntries,
    partialCount: partialEntries.length,
    syncStatus,
    pendingCount,
    isInitializing,
    isStarting: startSessionMutation.isPending,
    isCompleting: completeSessionMutation.isPending,
    startError: startSessionMutation.error,
    completeError: completeSessionMutation.error,
    completedThisWeek,
    completedWeekId,
    completedSessionId,
    completedLocationId,
    completedStatus,
    suggestedPOsCreated,
    rejectionReason,
    countItem,
    setPartialFlag,
    startNewSession,
    completeCount,
    flushDirtyEntries,
    retrySync,
    refetchSession,
  };
}
