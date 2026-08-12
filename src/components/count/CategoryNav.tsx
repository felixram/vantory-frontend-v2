import { cn } from "@/lib/utils";

interface CategoryNavProps {
  categories: string[];
  activeCategory: string;
  onSelect: (cat: string) => void;
  progressByCategory: Map<string, { counted: number; total: number }>;
}

export function CategoryNav({ categories, activeCategory, onSelect, progressByCategory }: CategoryNavProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {categories.map((cat) => {
        const progress = progressByCategory.get(cat);
        const isComplete = progress ? progress.counted === progress.total : false;
        const isActive = cat === activeCategory;

        return (
          <button
            key={cat}
            onClick={() => onSelect(cat)}
            className={cn(
              "flex flex-shrink-0 flex-col items-center gap-0.5 rounded-xl px-4 py-2.5 text-left transition-all duration-200",
              "touch-manipulation",
              isActive
                ? "bg-cyan-500/20 ring-1 ring-cyan-500/40"
                : isComplete
                  ? "bg-emerald-500/10 ring-1 ring-emerald-500/30"
                  : "bg-zinc-800/50 ring-1 ring-zinc-800",
            )}
          >
            <span
              className={cn(
                "text-sm font-semibold leading-tight",
                isActive ? "text-cyan-300" : isComplete ? "text-emerald-400" : "text-zinc-300",
              )}
            >
              {cat}
            </span>
            {progress && (
              <span
                className={cn(
                  "text-[10px] font-medium",
                  isActive ? "text-cyan-500" : isComplete ? "text-emerald-600" : "text-zinc-600",
                )}
              >
                {progress.counted}/{progress.total}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
