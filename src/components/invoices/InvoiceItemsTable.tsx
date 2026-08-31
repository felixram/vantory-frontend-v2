"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Package, AlertTriangle, PackageX, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { lineTotalWithDiscount } from "@/lib/discountMath";
import { formatMoney } from "@/lib/formatMoney";
import { INVOICE_STATUS } from "@/lib/constants/invoiceStatus";
import { DiscrepancyBadge } from "./DiscrepancyBadge";
import { InvoiceProductPicker } from "./InvoiceProductPicker";
import { InvoiceTaxRatePicker } from "./InvoiceTaxRatePicker";

// Same set InvoiceStatusPoller treats as "still working" — items are never
// inserted until processing clears this range, so an empty list here means
// "not ready yet," not "extraction found nothing."
const PROCESSING_STATES: string[] = [INVOICE_STATUS.PENDING, INVOICE_STATUS.PROCESSING, INVOICE_STATUS.EXTRACTED];

interface InvoiceItem {
  id: string;
  extracted_name: string | null;
  extracted_qty: number | null;
  extracted_unit_price: number | null;
  matched_product_id: string | null;
  confirmed_product_id: string | null;
  confirmed_qty: number | null;
  confirmed_unit_price: number | null;
  has_qty_discrepancy: boolean;
  has_price_discrepancy: boolean;
  qty_discrepancy_amount: number | null;
  price_discrepancy_amount: number | null;
  match_method: string | null;
  is_out_of_stock: boolean;
  extracted_discount_percent: number | null;
  is_taxable: boolean;
  extracted_tax_amount: number | null;
  confirmed_tax_amount: number | null;
  matched_tax_rate_id: string | null;
  confirmed_tax_rate_id: string | null;
  matchedProduct: { id: string; name: string; sku?: string | null } | null;
  confirmedProduct: { id: string; name: string; sku?: string | null } | null;
  matchedTaxRate: { id: string; name: string; rate: number } | null;
  confirmedTaxRate: { id: string; name: string; rate: number } | null;
}

interface InvoiceItemsTableProps {
  items: InvoiceItem[];
  /** ISO 4217 code for this invoice (null = tenant default / USD). */
  currency?: string | null;
  // Invoice-level tax data for the totals summary
  invoiceSubtotal?: number | null;
  invoiceTaxAmount?: number | null;
  invoiceTotal?: number | null;
  /** Enables product matching, qty/price editing, and OOS/taxable toggles. Only valid while the invoice is REVIEW/MATCHED and the viewer is elevated. */
  isEditable?: boolean;
  /** Distinguishes "still extracting, no items yet" from a genuinely empty result. */
  status?: string;
}

// Grid ratios — desktop: 4.4 : 4.3 : 1 : 1 : 1 : 3.3 (Description, Product, Qty,
// Price, Total, Discrepancies). Mobile collapses to Description + Qty + Price +
// Total (Product shown inline under Description, Discrepancies shown below the
// row instead) — arbitrary-value Tailwind classes since this grid shape is
// specific to this one table, not worth a theme-level custom utility.
const GRID_COLS = "grid-cols-[6fr_2fr_2fr_2fr] sm:grid-cols-[4.4fr_4.3fr_1fr_1fr_1fr_3.3fr]";

function ItemRow({ item, isEditable, currency }: { item: InvoiceItem; isEditable: boolean; currency?: string | null }) {
  const router = useRouter();
  const resolvedProduct = item.confirmedProduct || item.matchedProduct;
  const resolvedProductId = item.confirmed_product_id || item.matched_product_id || "";
  const displayName = item.extracted_name || "Unnamed item";

  const qty = item.confirmed_qty ?? item.extracted_qty ?? 0;
  const unitPrice = item.confirmed_unit_price ?? item.extracted_unit_price ?? 0;
  const discount = item.extracted_discount_percent ?? 0;
  const lineTotal = lineTotalWithDiscount(qty, unitPrice, discount);

  const [editQty, setEditQty] = useState(String(qty));
  const [editPrice, setEditPrice] = useState(String(unitPrice));

  const hasQtyDiscrepancy = item.has_qty_discrepancy;
  const hasPriceDiscrepancy = item.has_price_discrepancy;

  // The rate implied by this line's tax amount — Gemini only ever extracts a
  // dollar amount, never a percentage, so this is recomputed client-side the
  // same way taxRateMatcher.ts does it server-side, purely for display when
  // there's no matched/confirmed rate to show instead.
  const taxAmount = item.confirmed_tax_amount ?? item.extracted_tax_amount ?? null;
  const computedRate = item.is_taxable && taxAmount != null && lineTotal > 0 ? (taxAmount / lineTotal) * 100 : null;
  const resolvedTaxRate = item.confirmedTaxRate ?? item.matchedTaxRate;
  const resolvedTaxRateId = item.confirmed_tax_rate_id ?? item.matched_tax_rate_id;
  const resolvedTaxRateLabel = resolvedTaxRate ? `${resolvedTaxRate.name} (${resolvedTaxRate.rate}%)` : null;

  const updateMatchMutation = trpc.invoice.updateItemMatch.useMutation({
    onSuccess: () => router.refresh(),
    onError: (err) => toast.error(err.message || "Failed to update item"),
  });
  const toggleOOSMutation = trpc.invoice.toggleOutOfStock.useMutation({
    onSuccess: () => router.refresh(),
    onError: (err) => toast.error(err.message || "Failed to update item"),
  });
  const toggleTaxableMutation = trpc.invoice.toggleItemTaxable.useMutation({
    onSuccess: () => router.refresh(),
    onError: (err) => toast.error(err.message || "Failed to update item"),
  });
  const matchTaxRateMutation = trpc.invoice.matchItemTaxRate.useMutation({
    onSuccess: () => router.refresh(),
    onError: (err) => toast.error(err.message || "Failed to update tax rate"),
  });

  const isUpdating =
    updateMatchMutation.isPending ||
    toggleOOSMutation.isPending ||
    toggleTaxableMutation.isPending ||
    matchTaxRateMutation.isPending;

  const handleTaxRateChange = useCallback(
    (taxRateId: string | null) => {
      matchTaxRateMutation.mutate({ invoiceItemId: item.id, taxRateId });
    },
    [item.id, matchTaxRateMutation]
  );

  const handleProductChange = useCallback(
    (productId: string) => {
      updateMatchMutation.mutate({ invoiceItemId: item.id, productId });
    },
    [item.id, updateMatchMutation]
  );

  const handleQtyBlur = useCallback(() => {
    const numQty = Number(editQty);
    if (!resolvedProductId || isNaN(numQty) || numQty === qty) return;
    updateMatchMutation.mutate(
      { invoiceItemId: item.id, productId: resolvedProductId, qty: numQty },
      { onError: () => setEditQty(String(qty)) } // revert so the input doesn't keep showing an unsaved value the Total/Subtotal below never reflected
    );
  }, [item.id, resolvedProductId, editQty, qty, updateMatchMutation]);

  const handlePriceBlur = useCallback(() => {
    const numPrice = Number(editPrice);
    if (!resolvedProductId || isNaN(numPrice) || numPrice === unitPrice) return;
    updateMatchMutation.mutate(
      { invoiceItemId: item.id, productId: resolvedProductId, unitPrice: numPrice },
      { onError: () => setEditPrice(String(unitPrice)) }
    );
  }, [item.id, resolvedProductId, editPrice, unitPrice, updateMatchMutation]);

  return (
    <div
      className={cn(
        "border-b border-indigo-900/20 px-4 py-3 transition-colors hover:bg-indigo-950/10",
        item.is_out_of_stock && "bg-red-950/5",
        hasQtyDiscrepancy && !item.is_out_of_stock && "border-l-2 border-l-amber-500/40",
        hasPriceDiscrepancy && !hasQtyDiscrepancy && !item.is_out_of_stock && "border-l-2 border-l-rose-500/40",
        item.is_out_of_stock && "border-l-2 border-l-red-500/40"
      )}
    >
      <div className={cn("grid gap-2 sm:gap-3", GRID_COLS)}>
        {/* Description */}
        <div className="flex items-center min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <p
                className={cn(
                  "truncate text-sm",
                  item.is_out_of_stock ? "text-zinc-500 line-through" : "text-zinc-300"
                )}
                title={displayName}
              >
                {displayName}
              </p>
              {item.is_out_of_stock ? (
                isEditable ? (
                  <button
                    type="button"
                    onClick={() => toggleOOSMutation.mutate({ invoiceItemId: item.id })}
                    disabled={isUpdating}
                    className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-red-500/15 px-1.5 py-0.5 text-[9px] font-medium text-red-400 transition-colors hover:bg-red-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                    title="Unmark out of stock"
                  >
                    <PackageX className="h-2.5 w-2.5" />
                    OOS
                  </button>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-red-500/15 px-1.5 py-0.5 text-[9px] font-medium text-red-400">
                    <PackageX className="h-2.5 w-2.5" />
                    OOS
                  </span>
                )
              ) : isEditable ? (
                <button
                  type="button"
                  onClick={() => toggleOOSMutation.mutate({ invoiceItemId: item.id })}
                  disabled={isUpdating}
                  className="shrink-0 rounded-full p-0.5 text-zinc-600 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                  title="Mark as out of stock"
                >
                  <PackageX className="h-3 w-3" />
                </button>
              ) : null}
              {/* Tax badge */}
              {item.is_taxable ? (
                isEditable ? (
                  <InvoiceTaxRatePicker
                    value={resolvedTaxRateId}
                    selectedLabel={resolvedTaxRateLabel}
                    computedRate={computedRate}
                    onChange={handleTaxRateChange}
                    onMarkNonTaxable={() => toggleTaxableMutation.mutate({ invoiceItemId: item.id })}
                    disabled={isUpdating}
                  />
                ) : (
                  <span
                    className="inline-flex shrink-0 items-center rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[9px] font-medium text-indigo-400"
                    title={resolvedTaxRateLabel ?? undefined}
                  >
                    {resolvedTaxRateLabel ?? "T"}
                  </span>
                )
              ) : isEditable ? (
                <button
                  type="button"
                  onClick={() => toggleTaxableMutation.mutate({ invoiceItemId: item.id })}
                  disabled={isUpdating}
                  className="inline-flex shrink-0 items-center rounded-full bg-zinc-700/30 px-1.5 py-0.5 text-[9px] font-medium text-zinc-500 transition-colors hover:bg-zinc-700/50 disabled:cursor-not-allowed disabled:opacity-50"
                  title="Mark as taxable"
                >
                  NT
                </button>
              ) : (
                <span className="inline-flex shrink-0 items-center rounded-full bg-zinc-700/30 px-1.5 py-0.5 text-[9px] font-medium text-zinc-500">
                  NT
                </span>
              )}
              {/* Discount badge */}
              {discount > 0 && (
                <span className="inline-flex shrink-0 items-center rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-medium text-amber-400">
                  -{discount}%
                </span>
              )}
            </div>
            {item.match_method && (
              <span className="mt-0.5 inline-block rounded bg-zinc-800/80 px-1 py-px text-[9px] text-zinc-500">
                {item.match_method}
              </span>
            )}
            {/* Mobile: show product below description */}
            <div className="mt-1 sm:hidden min-w-0">
              {resolvedProduct ? (
                <div className="flex items-center gap-1">
                  <Package className="h-3 w-3 shrink-0 text-zinc-600" />
                  <span className="truncate text-xs text-zinc-500">{resolvedProduct.name}</span>
                </div>
              ) : (
                <span className="text-xs text-zinc-600">No match</span>
              )}
            </div>
          </div>
        </div>

        {/* Product — hidden on mobile */}
        <div className="hidden sm:flex items-center min-w-0">
          {isEditable ? (
            <InvoiceProductPicker
              value={resolvedProductId}
              selectedLabel={resolvedProduct?.name}
              onChange={handleProductChange}
              disabled={isUpdating}
              className="w-full"
            />
          ) : resolvedProduct ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <Package className="h-3 w-3 shrink-0 text-zinc-600" />
              <span className="truncate text-sm text-zinc-300">{resolvedProduct.name}</span>
            </div>
          ) : (
            <span className="text-sm text-zinc-600">No match</span>
          )}
        </div>

        {/* Qty */}
        <div className="flex items-center justify-end">
          {isEditable ? (
            <input
              type="number"
              min="0"
              value={editQty}
              onChange={(e) => setEditQty(e.target.value)}
              onBlur={handleQtyBlur}
              disabled={isUpdating}
              className="w-full rounded border border-zinc-700 bg-zinc-800 px-1 py-1 text-right text-sm text-zinc-300 focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
          ) : (
            <span className={cn("font-mono text-sm", item.is_out_of_stock ? "text-zinc-600 line-through" : "text-zinc-300")}>{qty}</span>
          )}
        </div>

        {/* Price */}
        <div className="flex items-center justify-end">
          {isEditable ? (
            <input
              type="number"
              step="0.01"
              min="0"
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
              onBlur={handlePriceBlur}
              disabled={isUpdating}
              className="w-full rounded border border-zinc-700 bg-zinc-800 px-1 py-1 text-right text-sm text-zinc-300 focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
          ) : (
            <span className={cn("font-mono text-sm", item.is_out_of_stock ? "text-zinc-600 line-through" : "text-zinc-300")}>
              {formatMoney(Number(unitPrice), currency)}
            </span>
          )}
        </div>

        {/* Total */}
        <div className="flex items-center justify-end pl-2">
          <span className={cn("font-mono text-sm", item.is_out_of_stock ? "text-zinc-600 line-through" : "text-zinc-300")}>
            {formatMoney(lineTotal, currency)}
          </span>
        </div>

        {/* Discrepancies — hidden on mobile */}
        <div className="hidden sm:flex items-center pl-3 min-w-0">
          <div className="flex flex-wrap gap-0.5">
            {hasQtyDiscrepancy && <DiscrepancyBadge type="qty" amount={item.qty_discrepancy_amount} />}
            {hasPriceDiscrepancy && <DiscrepancyBadge type="price" amount={item.price_discrepancy_amount} />}
            {!hasQtyDiscrepancy && !hasPriceDiscrepancy && <span className="text-[10px] text-zinc-600">—</span>}
          </div>
        </div>
      </div>

      {/* Mobile discrepancy indicators */}
      {(hasQtyDiscrepancy || hasPriceDiscrepancy) && !item.is_out_of_stock && (
        <div className="flex items-center gap-1.5 mt-1.5 sm:hidden">
          {hasQtyDiscrepancy && <DiscrepancyBadge type="qty" amount={item.qty_discrepancy_amount} />}
          {hasPriceDiscrepancy && <DiscrepancyBadge type="price" amount={item.price_discrepancy_amount} />}
        </div>
      )}
    </div>
  );
}

export function InvoiceItemsTable({ items, currency, invoiceSubtotal, invoiceTaxAmount, invoiceTotal, isEditable = false, status }: InvoiceItemsTableProps) {
  if (!items || items.length === 0) {
    if (status && PROCESSING_STATES.includes(status)) {
      return (
        <div className="flex flex-col items-center justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
          <p className="mt-2 text-xs text-zinc-500">Processing invoice — extracting items...</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center py-6">
        <Package className="h-6 w-6 text-zinc-600" />
        <p className="mt-2 text-xs text-zinc-500">No items extracted</p>
      </div>
    );
  }

  const computedSubtotal = items
    .reduce((sum, item) => {
      if (item.is_out_of_stock) return sum;
      const qty = item.confirmed_qty ?? item.extracted_qty ?? 0;
      const price = item.confirmed_unit_price ?? item.extracted_unit_price ?? 0;
      const disc = item.extracted_discount_percent ?? 0;
      return sum + lineTotalWithDiscount(qty, price, disc);
    }, 0)
    .toFixed(2);

  const taxableCount = items.filter((i) => i.is_taxable && !i.is_out_of_stock).length;

  const computedTaxAmount = items.reduce((sum, item) => {
    if (item.is_out_of_stock || !item.is_taxable) return sum;
    return sum + (item.confirmed_tax_amount ?? item.extracted_tax_amount ?? 0);
  }, 0);

  const displayTaxAmountNum = invoiceTaxAmount ?? computedTaxAmount;
  const displayTotalNum = invoiceTotal ?? parseFloat(computedSubtotal) + displayTaxAmountNum;

  // Validation: compare line items sum vs extracted subtotal
  const subtotalMismatch = invoiceSubtotal != null && Math.abs(parseFloat(computedSubtotal) - invoiceSubtotal) > 0.01;
  const totalMismatch =
    invoiceTotal != null &&
    invoiceSubtotal != null &&
    invoiceTaxAmount != null &&
    Math.abs(invoiceSubtotal + invoiceTaxAmount - invoiceTotal) > 0.01;

  return (
    <div>
      {/* Header */}
      <div className="border-b border-indigo-900/20 bg-indigo-950/20 px-4 py-2.5">
        <div className={cn("grid gap-2 sm:gap-3 text-xs font-medium uppercase tracking-wider text-zinc-500", GRID_COLS)}>
          <div>Description</div>
          <div className="hidden sm:block">Product</div>
          <div className="text-right">Qty</div>
          <div className="text-right">Price</div>
          <div className="text-right pl-2">Total</div>
          <div className="hidden sm:block pl-3">Disc.</div>
        </div>
      </div>

      {/* Rows */}
      {items.map((item) => (
        <ItemRow key={item.id} item={item} isEditable={isEditable} currency={currency} />
      ))}

      {/* Footer — Subtotal / Tax / Total */}
      <div className="border-t border-indigo-900/30 bg-indigo-950/10 px-4 py-3">
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-500">Subtotal</span>
            <span className="font-mono text-sm text-zinc-300 w-24 text-right">{formatMoney(parseFloat(computedSubtotal), currency)}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-500">Tax{taxableCount > 0 ? ` (${taxableCount} items)` : ""}</span>
            <span className="font-mono text-sm text-zinc-300 w-24 text-right">{formatMoney(displayTaxAmountNum, currency)}</span>
          </div>
          <div className="w-40 border-t border-zinc-700/50 my-0.5" />
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-zinc-400">Total</span>
            <span className="font-mono text-base font-semibold text-white w-24 text-right">{formatMoney(displayTotalNum, currency)}</span>
          </div>
          {subtotalMismatch && (
            <div className="flex items-center gap-1 mt-1">
              <AlertTriangle className="h-3 w-3 text-amber-400" />
              <span className="text-[10px] text-amber-400">Line items sum differs from extracted subtotal</span>
            </div>
          )}
          {totalMismatch && (
            <div className="flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 text-amber-400" />
              <span className="text-[10px] text-amber-400">Subtotal + tax differs from extracted total</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
