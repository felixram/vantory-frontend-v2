import { Package, AlertTriangle, PackageX } from "lucide-react";
import { cn } from "@/lib/utils";
import { lineTotalWithDiscount } from "@/lib/discountMath";
import { DiscrepancyBadge } from "./DiscrepancyBadge";

interface InvoiceItem {
  id: string;
  extracted_name: string | null;
  extracted_qty: number | null;
  extracted_unit_price: number | null;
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
  matchedProduct: { id: string; name: string; sku?: string | null } | null;
  confirmedProduct: { id: string; name: string; sku?: string | null } | null;
}

interface InvoiceItemsTableProps {
  items: InvoiceItem[];
  // Invoice-level tax data for the totals summary
  invoiceSubtotal?: number | null;
  invoiceTaxAmount?: number | null;
  invoiceTotal?: number | null;
}

// Grid ratios — desktop: 4.4 : 4.3 : 1 : 1 : 1 : 3.3 (Description, Product, Qty,
// Price, Total, Discrepancies). Mobile collapses to Description + Qty + Price +
// Total (Product shown inline under Description, Discrepancies shown below the
// row instead) — arbitrary-value Tailwind classes since this grid shape is
// specific to this one table, not worth a theme-level custom utility.
const GRID_COLS = "grid-cols-[6fr_2fr_2fr_2fr] sm:grid-cols-[4.4fr_4.3fr_1fr_1fr_1fr_3.3fr]";

function ItemRow({ item }: { item: InvoiceItem }) {
  const resolvedProduct = item.confirmedProduct || item.matchedProduct;
  const displayName = item.extracted_name || "Unnamed item";

  const qty = item.confirmed_qty ?? item.extracted_qty ?? 0;
  const unitPrice = item.confirmed_unit_price ?? item.extracted_unit_price ?? 0;
  const discount = item.extracted_discount_percent ?? 0;
  const lineTotal = lineTotalWithDiscount(qty, unitPrice, discount);

  const hasQtyDiscrepancy = item.has_qty_discrepancy;
  const hasPriceDiscrepancy = item.has_price_discrepancy;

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
              {item.is_out_of_stock && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-red-500/15 px-1.5 py-0.5 text-[9px] font-medium text-red-400">
                  <PackageX className="h-2.5 w-2.5" />
                  OOS
                </span>
              )}
              {/* Tax badge */}
              {item.is_taxable ? (
                <span className="inline-flex shrink-0 items-center rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[9px] font-medium text-indigo-400">
                  T
                </span>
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
          {resolvedProduct ? (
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
          <span className={cn("font-mono text-sm", item.is_out_of_stock ? "text-zinc-600 line-through" : "text-zinc-300")}>
            {qty}
          </span>
        </div>

        {/* Price */}
        <div className="flex items-center justify-end">
          <span className={cn("font-mono text-sm", item.is_out_of_stock ? "text-zinc-600 line-through" : "text-zinc-300")}>
            ${Number(unitPrice).toFixed(2)}
          </span>
        </div>

        {/* Total */}
        <div className="flex items-center justify-end pl-2">
          <span className={cn("font-mono text-sm", item.is_out_of_stock ? "text-zinc-600 line-through" : "text-zinc-300")}>
            ${lineTotal.toFixed(2)}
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

export function InvoiceItemsTable({ items, invoiceSubtotal, invoiceTaxAmount, invoiceTotal }: InvoiceItemsTableProps) {
  if (!items || items.length === 0) {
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

  const displayTaxAmount = (invoiceTaxAmount ?? computedTaxAmount).toFixed(2);
  const displayTotal = (invoiceTotal ?? parseFloat(computedSubtotal) + parseFloat(displayTaxAmount)).toFixed(2);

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
        <ItemRow key={item.id} item={item} />
      ))}

      {/* Footer — Subtotal / Tax / Total */}
      <div className="border-t border-indigo-900/30 bg-indigo-950/10 px-4 py-3">
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-500">Subtotal</span>
            <span className="font-mono text-sm text-zinc-300 w-24 text-right">${computedSubtotal}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-500">Tax{taxableCount > 0 ? ` (${taxableCount} items)` : ""}</span>
            <span className="font-mono text-sm text-zinc-300 w-24 text-right">${displayTaxAmount}</span>
          </div>
          <div className="w-40 border-t border-zinc-700/50 my-0.5" />
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-zinc-400">Total</span>
            <span className="font-mono text-base font-semibold text-white w-24 text-right">${displayTotal}</span>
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
