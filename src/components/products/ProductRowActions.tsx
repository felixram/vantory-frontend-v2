"use client";

import { BarChart3, Edit2, Eye, MoreHorizontal, Percent, Trash2, TrendingUp } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";

function Soon() {
  return <span className="ml-auto text-[10px] font-medium uppercase tracking-wide text-zinc-600">Soon</span>;
}

export function ProductRowActions() {
  const { isElevated } = useAuth();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors duration-150 hover:bg-zinc-800 hover:text-zinc-300">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Open actions</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled className="opacity-50">
          <Eye className="mr-2 h-4 w-4 text-cyan-400" />
          View Details
          <Soon />
        </DropdownMenuItem>

        {isElevated && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled className="opacity-50">
              <TrendingUp className="mr-2 h-4 w-4 text-cyan-400" />
              Price History
              <Soon />
            </DropdownMenuItem>
            <DropdownMenuItem disabled className="opacity-50">
              <BarChart3 className="mr-2 h-4 w-4 text-violet-400" />
              Cost Analysis
              <Soon />
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem disabled className="opacity-50">
          <Edit2 className="mr-2 h-4 w-4 text-amber-400" />
          Edit
          <Soon />
        </DropdownMenuItem>
        <DropdownMenuItem disabled className="opacity-50">
          <Percent className="mr-2 h-4 w-4 text-emerald-400" />
          Tax Settings
          <Soon />
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuItem disabled className="text-rose-400 opacity-50">
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
          <Soon />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
