"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { LocationFormDialog } from "./LocationFormDialog";

export function AddLocationDialog() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex flex-shrink-0 items-center gap-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 px-4 py-2.5 text-sm font-medium text-cyan-400 ring-1 ring-inset ring-cyan-500/25 transition-colors duration-150 hover:from-cyan-500/30 hover:to-cyan-600/20"
      >
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">Add Location</span>
      </button>

      <LocationFormDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
