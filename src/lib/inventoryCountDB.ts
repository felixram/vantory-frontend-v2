import { openDB, type IDBPDatabase } from "idb";

export interface LocalEntry {
  id: string;
  session_id: string;
  stock_id: string;
  product_id: string;
  expected_qty: number;
  counted_qty: number | null;
  // Denormalized product data for offline rendering
  product_name: string;
  product_sku: string | null;
  category_name: string | null;
  category_id: string | null;
  // Which unit the counted_qty is expressed in
  unit: string | null;
  // All available units for this product (for the unit selector pills)
  available_units: string[];
  // Conversion factor data for available units
  unit_conversions?: Array<{ unit_name: string; conversion_factor: number; is_base_unit: boolean }>;
  // True = counter explicitly flagged "not done yet, more to count" —
  // distinct from counted_qty being null (never touched, an accepted
  // skip). Blocks session completion until resolved.
  is_partial: boolean;
  // Sync state: true = has local changes not yet confirmed by server
  dirty: boolean;
  last_synced_at: string | null;
}

export interface LocalSession {
  id: string;
  week_identifier: string;
  location_id: string;
  status: "ACTIVE" | "COMPLETED";
  created_at: string;
}

const DB_NAME = "vantory-inventory-count";
// Stays at 2 (bumped once already during this feature's development) —
// `idb` throws if a browser that already upgraded to 2 is asked to reopen
// at a lower version, so this never decrements once shipped.
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          if (!db.objectStoreNames.contains("session")) {
            db.createObjectStore("session", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("entries")) {
            const store = db.createObjectStore("entries", { keyPath: "id" });
            store.createIndex("by_session", "session_id", { unique: false });
          }
        }
        // v2 only added fields to existing entry records (is_partial, and
        // briefly areas/areasDirty during this feature's development) — no
        // object-store shape change, so there's nothing to do here.
      },
    });
  }
  return dbPromise;
}

/** Back-fills is_partial on records written before it existed. */
function withDefaults(entry: LocalEntry): LocalEntry {
  return { ...entry, is_partial: entry.is_partial ?? false };
}

export async function saveSession(session: LocalSession): Promise<void> {
  const db = await getDb();
  await db.put("session", session);
}

export async function getSession(id: string): Promise<LocalSession | undefined> {
  const db = await getDb();
  return db.get("session", id);
}

export async function saveEntries(entries: LocalEntry[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction("entries", "readwrite");
  await Promise.all(entries.map((e) => tx.store.put(e)));
  await tx.done;
}

export async function getEntriesForSession(sessionId: string): Promise<LocalEntry[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex("entries", "by_session", sessionId);
  return all.map(withDefaults);
}

export async function updateEntryCount(entryId: string, counted_qty: number, unit: string | null): Promise<void> {
  const db = await getDb();
  const entry = await db.get("entries", entryId);
  if (!entry) return;
  await db.put("entries", { ...withDefaults(entry), counted_qty, unit, dirty: true });
}

/** Sets is_partial without touching counted_qty/unit — the "not done yet" toggle. */
export async function updateEntryPartialFlag(entryId: string, is_partial: boolean): Promise<void> {
  const db = await getDb();
  const entry = await db.get("entries", entryId);
  if (!entry) return;
  await db.put("entries", { ...withDefaults(entry), is_partial, dirty: true });
}

export async function getDirtyEntries(sessionId: string): Promise<LocalEntry[]> {
  const all = await getEntriesForSession(sessionId);
  return all.filter((e) => e.dirty);
}

export async function markEntriesSynced(entryIds: string[], syncedAt: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction("entries", "readwrite");
  for (const id of entryIds) {
    const entry = await tx.store.get(id);
    if (entry) {
      await tx.store.put({ ...withDefaults(entry), dirty: false, last_synced_at: syncedAt });
    }
  }
  await tx.done;
}

export async function clearSessionData(sessionId: string): Promise<void> {
  const db = await getDb();
  const entries = await db.getAllFromIndex("entries", "by_session", sessionId);
  const tx = db.transaction("entries", "readwrite");
  await Promise.all(entries.map((e) => tx.store.delete(e.id)));
  await tx.done;
  await db.delete("session", sessionId);
}
