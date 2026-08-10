"use client";

import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface CopyableTextProps {
  value: string;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}

/** Click (or tap) to copy `value` to the clipboard, with a toast confirmation. */
export function CopyableText({ value, label = "Copied", className, children }: CopyableTextProps) {
  async function handleCopy(event: React.MouseEvent) {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied to clipboard`);
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Click to copy ${label}`}
      className={cn(
        "cursor-pointer border-0 bg-transparent p-0 text-left text-inherit transition-colors duration-150 hover:text-zinc-300 active:opacity-60",
        className
      )}
    >
      {children ?? value}
    </button>
  );
}
