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

/**
 * oldValue/newValue are stored as raw strings — JSON for structured changes
 * (item add/update/remove, status), plain text for others ("locked",
 * "removed"). Try JSON first, fall back to the raw string rather than
 * crashing on non-JSON values.
 */
function formatValue(raw: string | null | undefined): string {
  if (raw == null || raw === "" || raw === "null") return "—";
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return JSON.stringify(parsed);
    return String(parsed);
  } catch {
    return raw;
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
          {sorted.map((log) => (
            <tr key={log.id} className="align-top">
              <td className="whitespace-nowrap px-4 py-2.5 font-medium text-zinc-200">{fieldLabel(log.fieldChanged)}</td>
              <td className="max-w-xs px-4 py-2.5">
                <span className="break-all font-mono text-xs text-zinc-400">{formatValue(log.oldValue)}</span>
                <span className="mx-1.5 text-zinc-600">→</span>
                <span className="break-all font-mono text-xs text-zinc-300">{formatValue(log.newValue)}</span>
              </td>
              <td className="max-w-xs px-4 py-2.5 text-zinc-400">{log.reason || "—"}</td>
              <td className="whitespace-nowrap px-4 py-2.5 text-zinc-300">{log.userName}</td>
              <td className="whitespace-nowrap px-4 py-2.5 text-zinc-500">
                {new Date(log.createdAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
