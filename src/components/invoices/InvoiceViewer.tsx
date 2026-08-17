"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { FileText, ZoomIn, ZoomOut, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

interface InvoiceViewerProps {
  url?: string;
  filename?: string | null;
  contentType?: string | null;
  isLoading?: boolean;
  maxHeight?: string;
  className?: string;
}

export function InvoiceViewer({
  url,
  filename,
  contentType,
  isLoading,
  maxHeight = "calc(100vh - 16rem)",
  className,
}: InvoiceViewerProps) {
  const [zoom, setZoom] = useState(1);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleZoomIn = useCallback(() => setZoom((z) => Math.min(z + 0.25, 3)), []);
  const handleZoomOut = useCallback(() => setZoom((z) => Math.max(z - 0.25, 0.5)), []);

  // Once the user touches the PDF (Chrome's built-in viewer, its own
  // browsing context), it holds keyboard/pointer focus. Clicking something
  // else in the app then takes two clicks — Chrome appears to spend the
  // first one only returning focus to the top document, without completing
  // a full click on the actual target — most visibly reported as the page's
  // Back button needing a "first try" that does nothing. Blurring the
  // iframe on pointerdown (fires before click) returns focus to the parent
  // document a tick earlier, so the same click that starts the interaction
  // also completes it.
  useEffect(() => {
    function blurIframeOnOutsidePointerDown(e: PointerEvent) {
      if (document.activeElement === iframeRef.current && !iframeRef.current?.contains(e.target as Node)) {
        iframeRef.current?.blur();
      }
    }
    document.addEventListener("pointerdown", blurIframeOnOutsidePointerDown, true);
    return () => document.removeEventListener("pointerdown", blurIframeOnOutsidePointerDown, true);
  }, []);

  const isPdf = contentType?.includes("pdf");
  const isImage = contentType?.startsWith("image/");

  if (isLoading) {
    return (
      <div className={cn("overflow-hidden rounded-2xl border border-indigo-900/20 bg-zinc-900", className)}>
        {/* Skeleton toolbar */}
        <div className="flex items-center justify-between border-b border-indigo-900/20 bg-zinc-900/80 px-4 py-2">
          <div className="h-3 w-32 animate-pulse rounded bg-zinc-800" />
          <div className="h-7 w-7 animate-pulse rounded-lg bg-zinc-800" />
        </div>
        {/* Skeleton content */}
        <div className="flex flex-col items-center justify-center gap-3 bg-zinc-950 p-8" style={{ height: maxHeight }}>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50 animate-pulse">
            <FileText className="h-6 w-6 text-zinc-700" />
          </div>
          <div className="h-3 w-24 animate-pulse rounded bg-zinc-800/60" />
          <div className="h-2 w-16 animate-pulse rounded bg-zinc-800/40" />
        </div>
      </div>
    );
  }

  if (!url) {
    return (
      <div className={cn("flex h-96 flex-col items-center justify-center rounded-2xl border border-indigo-900/20 bg-zinc-900", className)}>
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-800/50">
          <FileText className="h-8 w-8 text-zinc-600" />
        </div>
        <p className="mt-4 text-sm text-zinc-500">No file available</p>
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-indigo-900/20 bg-zinc-900", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-indigo-900/20 bg-zinc-900/80 px-4 py-2">
        <span className="truncate text-xs text-zinc-400">{filename}</span>
        <div className="flex items-center gap-1">
          {isImage && (
            <>
              <button
                onClick={handleZoomOut}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[3rem] text-center text-xs text-zinc-500">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Content */}
      <div className="relative overflow-auto bg-zinc-950" style={{ maxHeight }}>
        {isPdf ? (
          <iframe
            ref={iframeRef}
            src={url}
            className="w-full border-0"
            style={{ height: maxHeight }}
            title={filename || "Invoice PDF"}
          />
        ) : isImage ? (
          <div className="flex items-center justify-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- signed R2 URL, not a static/optimizable asset */}
            <img
              src={url}
              alt={filename || "Invoice"}
              className="max-w-full transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
            />
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center">
            <div className="text-center">
              <FileText className="mx-auto h-10 w-10 text-zinc-600" />
              <p className="mt-2 text-sm text-zinc-500">
                Preview not available for this file type
              </p>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm text-indigo-400 hover:text-indigo-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open file
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
