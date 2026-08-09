"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface ComboboxOption {
  id: string;
  name: string;
}

interface ComboboxProps {
  value: string;
  options: ComboboxOption[];
  onChange: (id: string) => void;
  placeholder?: string;
  /** Label for an optional "clear" row rendered above the list. Omit to require a selection. */
  clearLabel?: string;
  /** Show the inline search box once the option list passes this length. Default 8. */
  searchThreshold?: number;
  disabled?: boolean;
  className?: string;
  isLoading?: boolean;
}

export function Combobox({
  value,
  options,
  onChange,
  placeholder = "Select...",
  clearLabel,
  searchThreshold = 8,
  disabled,
  className,
  isLoading,
}: ComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.id === value);

  const filteredOptions = useMemo(() => {
    if (!search) return options;
    const q = search.toLowerCase();
    return options.filter((o) => o.name.toLowerCase().includes(q));
  }, [options, search]);

  function close() {
    setIsOpen(false);
    setSearch("");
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

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        className="flex h-10 w-full items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-zinc-300 transition-colors duration-150 hover:border-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className={cn("min-w-0 flex-1 truncate text-left", !current && "text-zinc-500")}>
          {current ? current.name : placeholder}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 flex-shrink-0 text-zinc-500 transition-transform duration-150", isOpen && "rotate-180")}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-20 mt-1.5 w-full min-w-[14rem] overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 shadow-xl shadow-black/40 animate-in fade-in zoom-in-95 duration-100">
          {options.length > searchThreshold && (
            <div className="flex items-center gap-2 border-b border-zinc-800 px-3 py-2">
              <Search className="h-3.5 w-3.5 flex-shrink-0 text-zinc-500" />
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full bg-transparent text-xs text-zinc-200 outline-none placeholder:text-zinc-500"
              />
            </div>
          )}

          {clearLabel && (
            <>
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  close();
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800/60"
              >
                <span className="flex-1">{clearLabel}</span>
                {!value && <Check className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />}
              </button>
              <div className="h-px bg-zinc-800" />
            </>
          )}

          <div className="max-h-64 overflow-y-auto">
            {isLoading ? (
              <p className="px-3 py-3 text-xs text-zinc-500">Loading...</p>
            ) : filteredOptions.length === 0 ? (
              <p className="px-3 py-3 text-xs text-zinc-500">No results found</p>
            ) : (
              filteredOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onChange(option.id);
                    close();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800/60"
                >
                  <span className="flex-1 truncate">{option.name}</span>
                  {option.id === value && <Check className="h-3.5 w-3.5 flex-shrink-0 text-cyan-400" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
