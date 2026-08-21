import type { PurchaseOrderAuditLog as PurchaseOrderAuditLogEntry } from "@/types/purchaseOrder";

interface PurchaseOrderAuditLogProps {
  logs: PurchaseOrderAuditLogEntry[];
}

const FIELD_LABELS: Record<string, string> = {
  status: "Status",
  item_added: "Item Added",
  item_updated: "Item Updated",
  item_removed: "Item Removed",
  items_added: "Items Added",
  items: "Items Replaced",
  receiving_discrepancy: "Receiving Discrepancy",
  unlock: "Unlocked",
  lock: "Locked",
  supplier_id: "Supplier",
  destination_location_id: "Destination Location",
};

function fieldLabel(field: string) {
  return FIELD_LABELS[field] ?? field.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function money(v: unknown): string {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && !Number.isNaN(n) ? `$${n.toFixed(2)}` : "—";
}

function itemLine(item: { product_name?: string; qty?: unknown; unit?: unknown; unit_price?: unknown }): string {
  const name = item.product_name || "Unknown product";
  const qty = item.qty ?? "—";
  const unit = item.unit ? ` ${item.unit}` : "";
  return `${name}: qty ${qty}${unit} @ ${money(item.unit_price)}`;
}

/**
 * oldValue/newValue are stored as raw strings — JSON for structured changes
 * (item add/update/remove, receiving discrepancies), plain text for others
 * ("locked", "removed", a status/UUID value). Rather than dumping the raw
 * JSON, render each fieldChanged type as an actual sentence; anything not
 * special-cased below falls back to the plain string (or a best-effort
 * single-line JSON dump for genuinely unknown structured shapes).
 */
function renderOldNew(log: PurchaseOrderAuditLogEntry): { old: string; new: string } {
  const raw = (v: string | null | undefined) => (v == null || v === "" || v === "null" ? null : v);
  const oldRaw = raw(log.oldValue);
  const newRaw = raw(log.newValue);

  const tryParse = (v: string | null): unknown => {
    if (v == null) return null;
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  };

  switch (log.fieldChanged) {
    case "item_added": {
      const n = tryParse(newRaw) as Parameters<typeof itemLine>[0] | null;
      return { old: "—", new: n ? itemLine(n) : "—" };
    }
    case "item_updated": {
      const o = tryParse(oldRaw) as Parameters<typeof itemLine>[0] | null;
      const n = tryParse(newRaw) as Parameters<typeof itemLine>[0] | null;
      return { old: o ? itemLine(o) : "—", new: n ? itemLine(n) : "—" };
    }
    case "item_removed": {
      const o = tryParse(oldRaw) as Parameters<typeof itemLine>[0] | null;
      return { old: o ? itemLine(o) : "—", new: "Removed" };
    }
    case "receiving_discrepancy": {
      const o = tryParse(oldRaw);
      const n = tryParse(newRaw);
      const expected = Array.isArray(o) ? o : [];
      const received = Array.isArray(n) ? n : [];
      const oldLines = expected
        .map((d: { productName?: string; expectedQty?: unknown }) => `${d.productName || "Unknown product"}: expected ${d.expectedQty ?? "—"}`)
        .join("\n");
      const newLines = received
        .map((d: { productName?: string; receivedQty?: unknown }) => `${d.productName || "Unknown product"}: received ${d.receivedQty ?? "—"}`)
        .join("\n");
      return { old: oldLines || "—", new: newLines || "—" };
    }
    case "items": {
      const o = tryParse(oldRaw);
      const n = tryParse(newRaw);
      const oldCount = Array.isArray(o) ? o.length : 0;
      const newCount = Array.isArray(n) ? n.length : 0;
      return { old: `${oldCount} item${oldCount === 1 ? "" : "s"}`, new: `${newCount} item${newCount === 1 ? "" : "s"}` };
    }
    default: {
      // Plain scalar values (status, supplier/location IDs, "locked"/
      // "unlocked") pass through as-is. Anything that unexpectedly turns
      // out to be structured JSON still gets a readable (not raw) dump
      // rather than crashing.
      const format = (v: string | null) => {
        if (v == null) return "—";
        const parsed = tryParse(v);
        if (parsed && typeof parsed === "object") return JSON.stringify(parsed);
        return String(parsed);
      };
      return { old: format(oldRaw), new: format(newRaw) };
    }
  }
}

export function PurchaseOrderAuditLog({ logs }: PurchaseOrderAuditLogProps) {
  if (logs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center">
        <p className="text-sm text-zinc-500">No audit history yet.</p>
      </div>
    );
  }

  const sorted = [...logs].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-800 bg-zinc-900/60 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
            <th className="px-4 py-2.5">Field</th>
            <th className="px-4 py-2.5">Old → New</th>
            <th className="px-4 py-2.5">Reason</th>
            <th className="px-4 py-2.5">By</th>
            <th className="px-4 py-2.5">When</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/60">
          {sorted.map((log) => {
            const { old: oldText, new: newText } = renderOldNew(log);
            return (
              <tr key={log.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-2.5 font-medium text-zinc-200">{fieldLabel(log.fieldChanged)}</td>
                <td className="max-w-xs px-4 py-2.5">
                  <span className="whitespace-pre-line break-words text-xs text-zinc-400">{oldText}</span>
                  <span className="mx-1.5 text-zinc-600">→</span>
                  <span className="whitespace-pre-line break-words text-xs text-zinc-300">{newText}</span>
                </td>
                <td className="max-w-xs px-4 py-2.5 text-zinc-400">{log.reason || "—"}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-zinc-300">{log.userName}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-zinc-500">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
