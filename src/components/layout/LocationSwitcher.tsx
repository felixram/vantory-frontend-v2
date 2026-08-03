"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Check, ChevronDown, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSelectedLocation } from "@/hooks/useSelectedLocation";

export function LocationSwitcher() {
  const { selectedLocationId, isAll, isLocked, currentLocationName, locations, isReady, setSelectedLocationId } =
    useSelectedLocation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isReady) {
    return (
      <div className="border-b border-zinc-800/60 p-3">
        <div className="h-11 animate-pulse rounded-lg bg-zinc-800/50" />
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className="border-b border-zinc-800/60 p-3">
        <div className="relative flex items-center gap-2.5 overflow-hidden rounded-lg border border-cyan-500/20 bg-cyan-500/[0.05] px-3 py-2.5">
          <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/60 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/25 to-transparent" />
          <div className="relative flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md bg-cyan-500/20">
            <MapPin className="h-3 w-3 text-cyan-400" />
          </div>
          <span className="relative truncate text-xs font-medium text-cyan-300">
            {currentLocationName || "No location assigned"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative border-b border-zinc-800/60 p-3">
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="group relative flex w-full items-center gap-2.5 overflow-hidden rounded-lg border border-cyan-500/20 bg-cyan-500/[0.05] px-3 py-2.5 transition-all duration-150 hover:border-cyan-500/30 hover:bg-cyan-500/[0.08] hover:shadow-[0_4px_16px_-8px_rgba(34,211,238,0.35)]"
      >
        <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/25 to-transparent" />
        <div className="relative flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md bg-cyan-500/20">
          {isAll ? (
            <Building2 className="h-3 w-3 text-cyan-400" />
          ) : (
            <MapPin className="h-3 w-3 text-cyan-400" />
          )}
        </div>
        <span className="min-w-0 flex-1 truncate text-left text-xs font-medium text-cyan-300">
          {currentLocationName}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 flex-shrink-0 text-cyan-500/60 transition-transform duration-150",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute left-3 right-3 top-full z-20 mt-1.5 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/40 animate-in fade-in zoom-in-95 duration-100">
          <button
            onClick={() => {
              setSelectedLocationId(null);
              setIsOpen(false);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800/60"
          >
            <Building2 className="h-3.5 w-3.5 flex-shrink-0 text-zinc-500" />
            <span className="flex-1">All Locations</span>
            {isAll && <Check className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />}
          </button>

          <div className="h-px bg-zinc-800" />

          <div className="max-h-64 overflow-y-auto">
            {locations.map((location) => {
              const active = location.id === selectedLocationId;
              return (
                <button
                  key={location.id}
                  onClick={() => {
                    setSelectedLocationId(location.id);
                    setIsOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800/60"
                >
                  <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-zinc-500" />
                  <span className="flex-1 truncate">{location.name}</span>
                  {active && <Check className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
