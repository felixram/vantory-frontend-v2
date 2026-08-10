"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * Returns to wherever the user actually came from (list page/filters
 * intact) via real browser history, rather than a static link back to a
 * fixed list URL which would always reset filters/pagination.
 */
export function DetailBackButton({ fallbackHref }: { fallbackHref: string }) {
  const router = useRouter();

  function handleBack() {
    // history.length === 1 means this tab has no prior in-app entry (a
    // fresh/direct load) — router.back() would silently no-op in that
    // case, so fall back to the plain list instead of a dead button.
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  }

  return (
    <button
      onClick={handleBack}
      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-zinc-800 text-zinc-400 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
    >
      <ArrowLeft className="h-4 w-4" />
      <span className="sr-only">Back</span>
    </button>
  );
}
