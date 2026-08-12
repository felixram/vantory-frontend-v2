import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface StockPaginationProps {
  page: number;
  totalPages: number;
  search: string;
  location: string;
  supplier: string;
  status: string;
  archived: string;
}

export function StockPagination({
  page,
  totalPages,
  search,
  location,
  supplier,
  status,
  archived,
}: StockPaginationProps) {
  if (totalPages <= 1) return null;

  function hrefForPage(targetPage: number) {
    const params = new URLSearchParams({
      ...(search && { search }),
      ...(location && { location }),
      ...(supplier && { supplier }),
      ...(status && { status }),
      ...(archived && { archived }),
      ...(targetPage > 1 && { page: String(targetPage) }),
    });
    const qs = params.toString();
    return qs ? `/stock?${qs}` : "/stock";
  }

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );

  return (
    <div className="flex items-center justify-center gap-1.5">
      <Link
        href={hrefForPage(Math.max(1, page - 1))}
        aria-disabled={page === 1}
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors duration-150",
          page === 1 ? "pointer-events-none opacity-40" : "hover:border-zinc-700 hover:text-white"
        )}
      >
        <ChevronLeft className="h-4 w-4" />
      </Link>

      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && pages[i - 1]! < p - 1 && <span className="px-1 text-xs text-zinc-600">…</span>}
          <Link
            href={hrefForPage(p)}
            className={cn(
              "flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors duration-150",
              p === page
                ? "bg-cyan-500/15 text-cyan-400 ring-1 ring-inset ring-cyan-500/25"
                : "text-zinc-400 hover:bg-zinc-800/50 hover:text-white"
            )}
          >
            {p}
          </Link>
        </span>
      ))}

      <Link
        href={hrefForPage(Math.min(totalPages, page + 1))}
        aria-disabled={page === totalPages}
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors duration-150",
          page === totalPages ? "pointer-events-none opacity-40" : "hover:border-zinc-700 hover:text-white"
        )}
      >
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
