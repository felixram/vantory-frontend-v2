"use client";

import { useCallback, useState } from "react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Eye, EyeOff, ChevronDown, ChevronRight, RotateCcw, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Combobox } from "@/components/products/Combobox";
import type { RouterOutputs } from "@/lib/trpc";

type CountItemsData = RouterOutputs["inventoryCount"]["getCountItems"];

const UNCATEGORIZED_KEY = "uncategorized";

interface ProductItem {
  product_id: string;
  name: string;
  sku: string | null;
  excluded: boolean;
}

interface CategoryGroup {
  category_id: string;
  name: string;
  collapsed: boolean;
  products: ProductItem[];
}

/** Pure builder: turns the server's flat items+sortOrder into ordered, collapsible groups. */
function buildGroupsFromServerData(data: CountItemsData): CategoryGroup[] {
  const { items, sortOrder } = data;

  const catMap = new Map<string, { name: string; products: Map<string, ProductItem> }>();
  for (const item of items) {
    const catId = item.category_id ?? UNCATEGORIZED_KEY;
    const catName = item.category_name ?? "Uncategorized";
    if (!catMap.has(catId)) {
      catMap.set(catId, { name: catName, products: new Map() });
    }
    catMap.get(catId)!.products.set(item.product_id, {
      product_id: item.product_id,
      name: item.product_name,
      sku: item.sku,
      excluded: false,
    });
  }

  const catSortMap = new Map<string, number>();
  const prodSortMap = new Map<string, number>();
  const excludedSet = new Set<string>();

  for (const row of sortOrder) {
    if (!row.product_id) {
      catSortMap.set(row.category_id, row.sort_order);
    } else {
      prodSortMap.set(row.product_id, row.sort_order);
      if (row.excluded) excludedSet.add(row.product_id);
    }
  }

  const groupList: CategoryGroup[] = [];
  for (const [catId, cat] of catMap) {
    const products = Array.from(cat.products.values()).map((p) => ({
      ...p,
      excluded: excludedSet.has(p.product_id),
    }));
    products.sort((a, b) => {
      const aOrder = prodSortMap.get(a.product_id) ?? Infinity;
      const bOrder = prodSortMap.get(b.product_id) ?? Infinity;
      if (aOrder === bOrder) return a.name.localeCompare(b.name);
      return aOrder - bOrder;
    });
    groupList.push({ category_id: catId, name: cat.name, collapsed: false, products });
  }

  groupList.sort((a, b) => {
    const aOrder = catSortMap.get(a.category_id) ?? Infinity;
    const bOrder = catSortMap.get(b.category_id) ?? Infinity;
    if (aOrder === bOrder) return a.name.localeCompare(b.name);
    return aOrder - bOrder;
  });

  return groupList;
}

// ─── Sortable Category Header ───

function SortableCategoryHeader({ group, onToggleCollapse }: { group: CategoryGroup; onToggleCollapse: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `cat-${group.category_id}`,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="mb-1 flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-3"
    >
      <button
        type="button"
        className="flex h-11 w-11 min-h-[44px] min-w-[44px] touch-none cursor-grab items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-700/50 hover:text-white active:cursor-grabbing"
        {...attributes}
        {...listeners}
        aria-label={`Drag to reorder ${group.name}`}
      >
        <GripVertical className="h-5 w-5" />
      </button>

      <button type="button" onClick={onToggleCollapse} className="flex min-h-[44px] flex-1 items-center gap-2 text-left">
        {group.collapsed ? (
          <ChevronRight className="h-4 w-4 text-zinc-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-zinc-400" />
        )}
        <span className="text-sm font-semibold text-white">{group.name}</span>
        <span className="ml-auto text-xs text-zinc-500">{group.products.length} items</span>
      </button>
    </div>
  );
}

function CategoryHeaderOverlay({ group }: { group: CategoryGroup }) {
  return (
    <div className="flex scale-[1.02] items-center gap-2 rounded-lg border border-cyan-500/50 bg-zinc-800 px-3 py-3 shadow-lg shadow-cyan-500/10">
      <div className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center text-cyan-400">
        <GripVertical className="h-5 w-5" />
      </div>
      <div className="flex flex-1 items-center gap-2">
        <ChevronDown className="h-4 w-4 text-zinc-400" />
        <span className="text-sm font-semibold text-white">{group.name}</span>
        <span className="ml-auto text-xs text-zinc-500">{group.products.length} items</span>
      </div>
    </div>
  );
}

// ─── Sortable Product Row ───

function SortableProductRow({ product, onToggleExclude }: { product: ProductItem; onToggleExclude: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `prod-${product.product_id}`,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`ml-6 mb-1 flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/50 px-3 py-2 ${
        product.excluded ? "opacity-40" : ""
      }`}
    >
      <button
        type="button"
        className="flex h-11 w-11 min-h-[44px] min-w-[44px] touch-none cursor-grab items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-700/50 hover:text-white active:cursor-grabbing"
        {...attributes}
        {...listeners}
        aria-label={`Drag to reorder ${product.name}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
        <span className={`truncate text-sm text-white ${product.excluded ? "line-through" : ""}`}>{product.name}</span>
        {product.sku && <span className="truncate text-xs text-zinc-500">{product.sku}</span>}
      </div>

      <button
        type="button"
        onClick={onToggleExclude}
        className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-md transition-colors hover:bg-zinc-700/50"
        aria-label={product.excluded ? `Include ${product.name}` : `Exclude ${product.name}`}
      >
        {product.excluded ? <EyeOff className="h-4 w-4 text-zinc-500" /> : <Eye className="h-4 w-4 text-cyan-400" />}
      </button>
    </div>
  );
}

function ProductRowOverlay({ product }: { product: ProductItem }) {
  return (
    <div
      className={`flex scale-[1.02] items-center gap-2 rounded-md border border-cyan-500/50 bg-zinc-900 px-3 py-2 shadow-lg shadow-cyan-500/10 ${
        product.excluded ? "opacity-40" : ""
      }`}
    >
      <div className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center text-cyan-400">
        <GripVertical className="h-4 w-4" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
        <span className={`truncate text-sm text-white ${product.excluded ? "line-through" : ""}`}>{product.name}</span>
        {product.sku && <span className="truncate text-xs text-zinc-500">{product.sku}</span>}
      </div>
      {product.excluded ? (
        <EyeOff className="mr-3 h-4 w-4 text-zinc-500" />
      ) : (
        <Eye className="mr-3 h-4 w-4 text-cyan-400" />
      )}
    </div>
  );
}

interface CountSortOrderBuilderProps {
  /** Locations this user is allowed to manage — already scoped server-side (MANAGER gets just their own). */
  locations: { id: string; name: string }[];
  /** ADMIN can switch between locations; MANAGER is locked to their own. */
  isAdmin: boolean;
  /** MANAGER's own location — ignored when isAdmin is true. */
  defaultLocationId: string | null;
}

/**
 * Drag-drop builder for the physical walk-through order products get
 * counted in per location. Ported from v1's CountReorderPage — same
 * dnd-kit structure (category-level + per-category product-level sortable
 * contexts), same collapse/exclude/save/reset behavior. Swapped shadcn
 * Select for this app's Combobox and Loader2/inline spinners for the
 * house conventions.
 */
export function CountSortOrderBuilder({ locations, isAdmin, defaultLocationId }: CountSortOrderBuilderProps) {
  const [selectedLocationId, setSelectedLocationId] = useState(isAdmin ? "" : (defaultLocationId ?? ""));
  const locationId = isAdmin ? selectedLocationId : (defaultLocationId ?? "");

  const { data: countItemsData, isLoading: isLoadingItems } = trpc.inventoryCount.getCountItems.useQuery(
    { location_id: locationId },
    { enabled: !!locationId, refetchOnWindowFocus: false }
  );

  const utils = trpc.useUtils();
  const saveMutation = trpc.inventoryCount.saveCountSortOrder.useMutation({
    onSuccess: () => {
      utils.inventoryCount.getCountItems.invalidate();
      toast.success("Count order saved");
    },
    onError: (err) => toast.error(err.message || "Failed to save count order"),
  });

  const [activeId, setActiveId] = useState<string | null>(null);
  const [groups, setGroups] = useState<CategoryGroup[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  // Tracks which locationId `groups` was last built from — compared against
  // the current locationId during render (not in an effect) so a location
  // switch or an explicit Reset synchronously rebuilds groups from server
  // data before paint. Same pattern as useStockUnitState's prevConversions.
  const [builtForLocationId, setBuiltForLocationId] = useState<string | null>(null);

  if (countItemsData && locationId !== builtForLocationId) {
    setBuiltForLocationId(locationId);
    setGroups(buildGroupsFromServerData(countItemsData));
    setHasChanges(false);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const activeType = activeId?.startsWith("cat-") ? "category" : activeId?.startsWith("prod-") ? "product" : null;
  const activeCategory = activeType === "category" ? groups.find((g) => `cat-${g.category_id}` === activeId) : null;
  const activeProduct =
    activeType === "product" ? groups.flatMap((g) => g.products).find((p) => `prod-${p.product_id}` === activeId) : null;

  const categoryIds = groups.map((g) => `cat-${g.category_id}`);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over || active.id === over.id) return;

    const activeStr = String(active.id);
    const overStr = String(over.id);

    if (activeStr.startsWith("cat-") && overStr.startsWith("cat-")) {
      setGroups((prev) => {
        const oldIndex = prev.findIndex((g) => `cat-${g.category_id}` === activeStr);
        const newIndex = prev.findIndex((g) => `cat-${g.category_id}` === overStr);
        if (oldIndex === -1 || newIndex === -1) return prev;
        return arrayMove(prev, oldIndex, newIndex);
      });
      setHasChanges(true);
      return;
    }

    if (activeStr.startsWith("prod-") && overStr.startsWith("prod-")) {
      const activeProdId = activeStr.replace("prod-", "");
      const overProdId = overStr.replace("prod-", "");

      setGroups((prev) => {
        const groupIndex = prev.findIndex((g) => g.products.some((p) => p.product_id === activeProdId));
        if (groupIndex === -1) return prev;

        const group = prev[groupIndex]!;
        const overInSame = group.products.some((p) => p.product_id === overProdId);
        if (!overInSame) return prev;

        const oldIndex = group.products.findIndex((p) => p.product_id === activeProdId);
        const newIndex = group.products.findIndex((p) => p.product_id === overProdId);
        if (oldIndex === -1 || newIndex === -1) return prev;

        const newProducts = arrayMove(group.products, oldIndex, newIndex);
        const newGroups = [...prev];
        newGroups[groupIndex] = { ...group, products: newProducts };
        return newGroups;
      });
      setHasChanges(true);
    }
  }, []);

  const toggleCollapse = useCallback((categoryId: string) => {
    setGroups((prev) => prev.map((g) => (g.category_id === categoryId ? { ...g, collapsed: !g.collapsed } : g)));
  }, []);

  const toggleExclude = useCallback((productId: string) => {
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        products: g.products.map((p) => (p.product_id === productId ? { ...p, excluded: !p.excluded } : p)),
      }))
    );
    setHasChanges(true);
  }, []);

  const handleSave = useCallback(async () => {
    if (!locationId) return;

    const order: Array<{ category_id: string; product_id: string | null; sort_order: number; excluded: boolean }> = [];
    let sortIndex = 0;
    for (const group of groups) {
      // Skip uncategorized groups — no valid category_id for the DB.
      const hasValidCategory = group.category_id !== UNCATEGORIZED_KEY;
      if (!hasValidCategory) continue;

      order.push({ category_id: group.category_id, product_id: null, sort_order: sortIndex++, excluded: false });
      for (const product of group.products) {
        order.push({
          category_id: group.category_id,
          product_id: product.product_id,
          sort_order: sortIndex++,
          excluded: product.excluded,
        });
      }
    }

    await saveMutation.mutateAsync({ location_id: locationId, order });
    setHasChanges(false);
  }, [locationId, groups, saveMutation]);

  const handleReset = useCallback(() => {
    setBuiltForLocationId(null);
  }, []);

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center">
        <p className="text-sm text-zinc-500">Drag categories and products into the order they&apos;re physically counted.</p>

        {isAdmin && (
          <div className="w-full sm:ml-auto sm:w-64">
            <Combobox
              value={selectedLocationId}
              options={locations}
              onChange={setSelectedLocationId}
              placeholder="Select location"
            />
          </div>
        )}

        {!isAdmin && defaultLocationId && (
          <span className="text-sm text-zinc-400 sm:ml-auto">
            {locations.find((l) => l.id === defaultLocationId)?.name ?? "Your Location"}
          </span>
        )}
      </div>

      <div className="flex-1 pb-24">
        {!locationId && (
          <div className="flex h-48 items-center justify-center">
            <p className="text-sm text-zinc-500">Select a location to manage count order.</p>
          </div>
        )}

        {locationId && isLoadingItems && (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
          </div>
        )}

        {locationId && !isLoadingItems && groups.length === 0 && (
          <div className="flex h-48 items-center justify-center">
            <p className="text-sm text-zinc-500">No stock items found at this location.</p>
          </div>
        )}

        {groups.length > 0 && (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={categoryIds} strategy={verticalListSortingStrategy}>
              {groups.map((group) => (
                <div key={group.category_id} className="mb-3">
                  <SortableCategoryHeader group={group} onToggleCollapse={() => toggleCollapse(group.category_id)} />

                  {!group.collapsed && (
                    <SortableContext
                      items={group.products.map((p) => `prod-${p.product_id}`)}
                      strategy={verticalListSortingStrategy}
                    >
                      {group.products.map((product) => (
                        <SortableProductRow
                          key={product.product_id}
                          product={product}
                          onToggleExclude={() => toggleExclude(product.product_id)}
                        />
                      ))}
                    </SortableContext>
                  )}
                </div>
              ))}
            </SortableContext>

            <DragOverlay>
              {activeCategory ? (
                <CategoryHeaderOverlay group={activeCategory} />
              ) : activeProduct ? (
                <ProductRowOverlay product={activeProduct} />
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {groups.length > 0 && (
        <div className="sticky bottom-0 flex items-center gap-3 border-t border-zinc-800 bg-zinc-950 px-1 py-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={saveMutation.isPending}
            className="flex h-11 items-center gap-2 rounded-xl border border-zinc-700 px-4 text-sm text-zinc-300 transition-colors hover:bg-zinc-800 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!hasChanges || saveMutation.isPending}
            className="ml-auto flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-6 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saveMutation.isPending ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Order
          </button>
        </div>
      )}
    </div>
  );
}
