"use client";

import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from "recharts";
import { getChartColor } from "@/lib/dashboardHelpers";
import type { CategoryDistribution } from "@/hooks/useDashboard";

interface TooltipPayload {
  name: string;
  value: number;
  payload: { name: string; value: number; percentage: number; fill: string };
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0]!.payload;

  return (
    <div className="rounded-lg border border-zinc-700/50 bg-zinc-900/95 px-4 py-3 shadow-xl backdrop-blur-sm">
      <div className="mb-2 flex items-center gap-2">
        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: data.fill }} />
        <p className="text-sm font-semibold text-white">{data.name}</p>
      </div>
      <div className="flex items-baseline gap-3">
        <div className="flex items-baseline gap-1">
          <span className="font-mono text-xl font-bold text-white">{data.value}</span>
          <span className="text-xs text-zinc-500">items</span>
        </div>
        <div className="flex h-5 items-center rounded-full bg-cyan-500/10 px-2">
          <span className="text-xs font-semibold text-cyan-400">{data.percentage}%</span>
        </div>
      </div>
    </div>
  );
}

export function CategoryPieChart({ data }: { data: CategoryDistribution[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[250px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
            <svg className="h-6 w-6 text-zinc-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2a10 10 0 0 1 10 10" />
            </svg>
          </div>
          <p className="text-sm font-medium text-zinc-500">No data available</p>
          <p className="mt-1 text-xs text-zinc-600">Add stock to see category distribution</p>
        </div>
      </div>
    );
  }

  const enhancedData = data.map((entry, index) => ({ ...entry, fill: getChartColor(index, entry.name) }));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <PieChart>
        <Pie
          data={enhancedData}
          cx="50%"
          cy="48%"
          labelLine={false}
          outerRadius={60}
          innerRadius={33}
          dataKey="value"
          stroke="#09090b"
          strokeWidth={2}
          animationDuration={400}
        >
          {enhancedData.map((entry, index) => (
            <Cell key={index} fill={entry.fill} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ color: "#71717a", fontSize: 12, paddingTop: 12 }}
          verticalAlign="bottom"
          height={40}
          iconSize={10}
          iconType="circle"
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
