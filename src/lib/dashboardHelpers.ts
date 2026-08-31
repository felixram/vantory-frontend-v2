import { formatMoney } from "@/lib/formatMoney";

// Premium cyan-centric palette with complementary accents
export const CHART_COLORS = [
  "#22d3ee", // cyan-400 - primary
  "#a78bfa", // violet-400
  "#f472b6", // pink-400
  "#fbbf24", // amber-400
  "#34d399", // emerald-400
  "#60a5fa", // blue-400
  "#fb923c", // orange-400
  "#c084fc", // purple-400
];

export function getChartColor(index: number, categoryName?: string): string {
  if (categoryName === "Uncategorized") return "#52525b"; // zinc-600
  if (categoryName === "Other") return "#3f3f46"; // zinc-700
  return CHART_COLORS[index % CHART_COLORS.length]!;
}

/**
 * Headline money figure (no cents), e.g. dashboard KPIs and report totals.
 * Pass the relevant currency — the tenant default for internal figures, or
 * a specific entity's currency — defaults to USD when unknown.
 */
export function formatCurrency(value: number, currency: string = "USD"): string {
  return formatMoney(value, currency, { whole: true });
}
