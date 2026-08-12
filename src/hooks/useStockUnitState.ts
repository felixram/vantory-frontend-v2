"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { findBaseUnit, findUnit, type UnitConversion } from "@/lib/unitConversion";

export type DefaultUnitStrategy = "base" | "firstPurchasable";

function computeDefaultUnitName(
  conversions: UnitConversion[] | undefined,
  strategy: DefaultUnitStrategy
): string {
  if (!conversions || conversions.length === 0) return "";

  if (strategy === "firstPurchasable") {
    const purchasableNonBase = conversions.find((c) => c.is_purchasable !== false && !c.is_base_unit);
    const purchasable = conversions.find((c) => c.is_purchasable !== false);
    return purchasableNonBase?.unit_name ?? purchasable?.unit_name ?? conversions[0]!.unit_name;
  }

  return findBaseUnit(conversions)?.unit_name ?? conversions[0]!.unit_name;
}

interface UseStockUnitStateArgs {
  productId: string;
  /** The dialog using this hook is currently open. Gates the conversions query so closed dialogs don't fetch. */
  enabled: boolean;
  /**
   * How the auto-selected default unit is chosen when conversions arrive.
   * - "base" (default): pick the base unit.
   * - "firstPurchasable": pick the first purchasable non-base unit, falling
   *   back to the first purchasable, then the first unit. Used by Add Stock,
   *   where the user is typically entering a count in the purchase-side
   *   unit (e.g. Cases) rather than the storage unit.
   */
  defaultUnitStrategy?: DefaultUnitStrategy;
}

/**
 * Shared state for the unit picker used by the Adjust/Add/SetStockField/
 * Transfer stock dialogs. Consolidates the conversions query, default-unit
 * selection, and derived conversion data so each dialog only has to render.
 * All unit math still goes through @/lib/unitConversion — this hook only
 * owns the state. Ported from v1's useStockUnitState.ts, which this session's
 * research flagged as the one well-factored piece of v1's Stock feature.
 */
export function useStockUnitState({ productId, enabled, defaultUnitStrategy = "base" }: UseStockUnitStateArgs) {
  const [unitName, setUnitName] = useState("");

  const { data: conversions } = trpc.unitConversion.getByProduct.useQuery(
    { product_id: productId },
    { enabled: !!productId && enabled }
  );

  // Default unit is derived from the conversions query result, not a prop —
  // adjusted during render (React's recommended pattern) rather than in an
  // effect, which would cause an extra render pass every time the query
  // resolves.
  const [prevConversions, setPrevConversions] = useState(conversions);
  if (conversions !== prevConversions) {
    setPrevConversions(conversions);
    setUnitName(computeDefaultUnitName(conversions, defaultUnitStrategy));
  }

  const selectedConversion = conversions ? findUnit(conversions, unitName) : undefined;
  const conversionFactor = selectedConversion?.conversion_factor ?? 1;
  const isBaseUnit = selectedConversion?.is_base_unit ?? true;
  const baseUnitName = conversions ? findBaseUnit(conversions)?.unit_name : undefined;

  const hasMultipleUnits = !!conversions && conversions.length > 1;
  const hasSingleUnit = !!conversions && conversions.length === 1;
  const singleUnitName = hasSingleUnit ? conversions![0]!.unit_name : null;

  return {
    conversions: conversions as UnitConversion[] | undefined,
    unitName,
    setUnitName,
    selectedConversion,
    conversionFactor,
    isBaseUnit,
    baseUnitName,
    hasMultipleUnits,
    hasSingleUnit,
    singleUnitName,
  };
}
