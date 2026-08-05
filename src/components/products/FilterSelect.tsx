"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface FilterSelectProps {
  label: string;
  value: string;
  options: { id: string; name: string }[];
  onChange: (id: string) => void;
}

export function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.id === value);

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

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="flex h-10 min-w-[160px] items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-zinc-300 transition-colors duration-150 hover:border-zinc-700"
      >
        <span className="min-w-0 flex-1 truncate text-left">{current ? current.name : `All ${label}`}</span>
        <ChevronDown
          className={cn("h-4 w-4 flex-shrink-0 text-zinc-500 transition-transform duration-150", isOpen && "rotate-180")}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-20 mt-1.5 w-56 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/40 animate-in fade-in zoom-in-95 duration-100">
          <button
            onClick={() => {
              onChange("");
              setIsOpen(false);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800/60"
          >
            <span className="flex-1">All {label}</span>
            {!value && <Check className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />}
          </button>

          <div className="h-px bg-zinc-800" />

          <div className="max-h-64 overflow-y-auto">
            {options.map((option) => (
              <button
                key={option.id}
                onClick={() => {
                  onChange(option.id);
                  setIsOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800/60"
              >
                <span className="flex-1 truncate">{option.name}</span>
                {option.id === value && <Check className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
