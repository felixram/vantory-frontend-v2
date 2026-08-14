"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useProductSearch } from "@/hooks/useProductSearch";
import { cn } from "@/lib/utils";

interface InvoiceProductPickerProps {
  value: string;
  /** Display name for `value` before any search is typed (e.g. the currently matched product's name). */
  selectedLabel?: string;
  onChange: (productId: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Compact search-and-pick dropdown for matching one invoice line to a
 * product. Same dropdown shell as Combobox, but driven by useProductSearch's
 * live debounced results instead of client-side filtering over a pre-loaded
 * list — the product catalog can be far too large to load up front.
 *
 * Deliberately unscoped by supplier (unlike ProductPicker.tsx's PO-creation
 * picker) — manual re-matching exists precisely to fix cases where the
 * automatic supplier match was wrong, so restricting the catalog to that
 * (possibly wrong) supplier would make the mismatch unfixable here.
 */
export function InvoiceProductPicker({ value, selectedLabel, onChange, disabled, className }: InvoiceProductPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { query, search, products, isLoading, hasQuery } = useProductSearch();

  function close() {
    setIsOpen(false);
  }

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        close();
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const showList = hasQuery;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        className="flex h-8 w-full items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-2 text-left text-sm text-zinc-300 transition-colors duration-150 hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className={cn("min-w-0 flex-1 truncate", !selectedLabel && "text-zinc-500")}>{selectedLabel || "Select..."}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 flex-shrink-0 text-zinc-500 transition-transform duration-150", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-20 mt-1.5 w-72 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/40 animate-in fade-in zoom-in-95 duration-100">
          <div className="border-b border-zinc-800 px-3 py-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Search products by name or SKU..."
              className="w-full bg-transparent text-xs text-zinc-200 outline-none placeholder:text-zinc-500"
            />
          </div>

          <div className="max-h-64 overflow-y-auto">
            {!showList ? (
              <p className="px-3 py-3 text-xs text-zinc-500">Type to search products</p>
            ) : isLoading ? (
              <p className="px-3 py-3 text-xs text-zinc-500">Loading...</p>
            ) : products.length === 0 ? (
              <p className="px-3 py-3 text-xs text-zinc-500">No products found</p>
            ) : (
              products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => {
                    onChange(product.id);
                    close();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{product.name}</span>
                    {product.sku && <span className="block truncate text-[10px] text-zinc-500">{product.sku}</span>}
                  </span>
                  {product.id === value && <Check className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
