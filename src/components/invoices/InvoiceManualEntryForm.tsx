"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, PencilLine } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useSuppliers } from "@/hooks/useSuppliers";
import { usePurchaseOrdersForSupplier } from "@/hooks/usePurchaseOrdersForSupplier";
import { Combobox } from "@/components/products/Combobox";

interface InvoiceManualEntryFormProps {
  invoiceId: string;
  /** Expanded by default once the admin has retried enough times. */
  defaultOpen?: boolean;
}

interface LineRow {
  description: string;
  sku: string;
  qty: string;
  unitPrice: string;
  unit: string;
  taxable: boolean;
}

function emptyRow(): LineRow {
  return { description: "", sku: "", qty: "", unitPrice: "", unit: "", taxable: true };
}

function toNumber(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Fallback for an invoice whose AI extraction keeps failing: the admin keys
 * the supplier + line items in by hand, and the invoice moves to REVIEW so
 * the normal confirm/stock flow takes over. Product matching for each line
 * happens afterwards in the standard REVIEW editor.
 */
export function InvoiceManualEntryForm({ invoiceId, defaultOpen = false }: InvoiceManualEntryFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);

  const { suppliers } = useSuppliers();
  const [supplierId, setSupplierId] = useState("");
  const [poId, setPoId] = useState("");
  const { purchaseOrders, isLoading: isLoadingPOs } = usePurchaseOrdersForSupplier(supplierId || null);

  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [subtotal, setSubtotal] = useState("");
  const [taxAmount, setTaxAmount] = useState("");
  const [total, setTotal] = useState("");
  const [rows, setRows] = useState<LineRow[]>([emptyRow()]);

  const manualEntry = trpc.invoice.manualEntry.useMutation({
    onSuccess: () => {
      toast.success("Invoice ready for review");
      router.refresh();
    },
    onError: (err) => toast.error(err.message || "Failed to save manual entry"),
  });

  const poOptions = purchaseOrders.map((po) => ({ id: po.id, name: po.po_number || po.id.slice(0, 8) }));

  function updateRow(index: number, patch: Partial<LineRow>) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function handleSubmit() {
    const items = rows
      .filter((r) => r.description.trim() !== "")
      .map((r) => ({
        description: r.description.trim(),
        sku: r.sku.trim() || undefined,
        qty: toNumber(r.qty) ?? 0,
        unitPrice: toNumber(r.unitPrice) ?? 0,
        unit: r.unit.trim() || undefined,
        taxable: r.taxable,
      }));

    if (items.length === 0) {
      toast.error("Add at least one line item with a description");
      return;
    }
    if (items.some((i) => i.qty <= 0)) {
      toast.error("Every line needs a quantity greater than zero");
      return;
    }

    manualEntry.mutate({
      invoiceId,
      supplierId: supplierId || null,
      purchaseOrderId: poId || null,
      invoiceNumber: invoiceNumber.trim() || undefined,
      subtotal: toNumber(subtotal),
      taxAmount: toNumber(taxAmount),
      total: toNumber(total),
      items,
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/50 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors duration-150 hover:bg-zinc-800"
      >
        <PencilLine className="h-4 w-4" />
        Enter invoice manually
      </button>
    );
  }

  const inputClass =
    "h-9 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 text-sm text-zinc-200 outline-none transition-colors focus:border-indigo-500 disabled:opacity-50";

  return (
    <div className="rounded-2xl border border-indigo-900/20 bg-zinc-900/80 p-5">
      <div className="mb-4 flex items-center gap-2">
        <PencilLine className="h-4 w-4 text-indigo-400" />
        <h3 className="text-sm font-medium text-zinc-300">Manual invoice entry</h3>
      </div>

      <p className="mb-4 text-xs text-zinc-500">
        Key the invoice in from the document above. On save it moves to Review, where you match each
        line to a product before confirming.
      </p>

      {/* Supplier + PO */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Supplier</label>
          <Combobox
            value={supplierId}
            options={suppliers}
            onChange={(id) => {
              setSupplierId(id);
              setPoId("");
            }}
            placeholder="Select supplier..."
            clearLabel="No supplier"
            disabled={manualEntry.isPending}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Purchase order (optional)</label>
          <Combobox
            value={poId}
            options={poOptions}
            onChange={setPoId}
            placeholder={supplierId ? "Select PO..." : "Select a supplier first"}
            clearLabel="No purchase order"
            disabled={manualEntry.isPending || !supplierId}
            isLoading={isLoadingPOs}
          />
        </div>
      </div>

      {/* Invoice-level fields */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Invoice #</label>
          <input className={inputClass} value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} disabled={manualEntry.isPending} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Subtotal</label>
          <input className={inputClass} inputMode="decimal" value={subtotal} onChange={(e) => setSubtotal(e.target.value)} disabled={manualEntry.isPending} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Tax</label>
          <input className={inputClass} inputMode="decimal" value={taxAmount} onChange={(e) => setTaxAmount(e.target.value)} disabled={manualEntry.isPending} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-zinc-500">Total</label>
          <input className={inputClass} inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} disabled={manualEntry.isPending} />
        </div>
      </div>

      {/* Line items */}
      <div className="mb-3 space-y-2">
        <div className="hidden gap-2 px-1 text-xs text-zinc-500 sm:grid sm:grid-cols-[4fr_1.4fr_1fr_1.4fr_1.4fr_auto]">
          <span>Description</span>
          <span>SKU</span>
          <span>Qty</span>
          <span>Unit</span>
          <span>Unit price</span>
          <span className="w-8" />
        </div>
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[4fr_1.4fr_1fr_1.4fr_1.4fr_auto]">
            <input
              className={inputClass}
              placeholder="Description"
              value={row.description}
              onChange={(e) => updateRow(i, { description: e.target.value })}
              disabled={manualEntry.isPending}
            />
            <input
              className={inputClass}
              placeholder="SKU"
              value={row.sku}
              onChange={(e) => updateRow(i, { sku: e.target.value })}
              disabled={manualEntry.isPending}
            />
            <input
              className={inputClass}
              inputMode="decimal"
              placeholder="Qty"
              value={row.qty}
              onChange={(e) => updateRow(i, { qty: e.target.value })}
              disabled={manualEntry.isPending}
            />
            <input
              className={inputClass}
              placeholder="ea / case"
              value={row.unit}
              onChange={(e) => updateRow(i, { unit: e.target.value })}
              disabled={manualEntry.isPending}
            />
            <input
              className={inputClass}
              inputMode="decimal"
              placeholder="0.00"
              value={row.unitPrice}
              onChange={(e) => updateRow(i, { unitPrice: e.target.value })}
              disabled={manualEntry.isPending}
            />
            <div className="flex items-center justify-between gap-2 sm:justify-center">
              <label className="flex items-center gap-1.5 text-xs text-zinc-500 sm:hidden">
                <input
                  type="checkbox"
                  checked={row.taxable}
                  onChange={(e) => updateRow(i, { taxable: e.target.checked })}
                  disabled={manualEntry.isPending}
                />
                Taxable
              </label>
              <input
                type="checkbox"
                className="hidden sm:block"
                checked={row.taxable}
                onChange={(e) => updateRow(i, { taxable: e.target.checked })}
                disabled={manualEntry.isPending}
                title="Taxable"
              />
              <button
                type="button"
                onClick={() => setRows((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)))}
                disabled={manualEntry.isPending || rows.length === 1}
                className="text-zinc-500 transition-colors hover:text-red-400 disabled:opacity-30"
                aria-label="Remove line"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setRows((prev) => [...prev, emptyRow()])}
        disabled={manualEntry.isPending}
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 transition-colors hover:text-indigo-300 disabled:opacity-50"
      >
        <Plus className="h-3.5 w-3.5" />
        Add line
      </button>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={manualEntry.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 transition-all hover:shadow-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {manualEntry.isPending ? "Saving…" : "Save & send to review"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={manualEntry.isPending}
          className="rounded-xl px-3 py-2 text-sm text-zinc-400 transition-colors hover:text-white disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
