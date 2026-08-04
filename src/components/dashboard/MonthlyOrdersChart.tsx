"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { BarChart3 } from "lucide-react";
import type { MonthlyOrder } from "@/hooks/useDashboard";

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-lg border border-zinc-700/50 bg-zinc-900/95 px-4 py-3 shadow-xl backdrop-blur-sm">
      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</p>
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-2xl font-bold text-white">{payload[0]!.value}</span>
        <span className="text-xs text-zinc-500">orders</span>
      </div>
    </div>
  );
}

export function MonthlyOrdersChart({ data }: { data: MonthlyOrder[] }) {
  // The backend always zero-fills all 6 months, so `data` is never actually
  // empty — check whether there's any real order activity in the window
  // instead of array length.
  const hasData = data.some((d) => d.orders > 0);

  if (!hasData) {
    return (
      <div className="flex h-[250px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/50">
            <BarChart3 className="h-6 w-6 text-zinc-600" />
          </div>
          <p className="text-sm font-medium text-zinc-500">No data available</p>
          <p className="mt-1 text-xs text-zinc-600">Create purchase orders to see trends</p>
        </div>
      </div>
    );
  }

  const maxOrders = Math.max(...data.map((d) => d.orders));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity={1} />
            <stop offset="100%" stopColor="#0891b2" stopOpacity={0.8} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="1 6" stroke="#27272a" vertical={false} strokeOpacity={0.5} />
        <XAxis dataKey="month" tick={{ fill: "#52525b", fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} dy={10} />
        <YAxis tick={{ fill: "#52525b", fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} dx={-5} allowDecimals={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(6, 182, 212, 0.05)", radius: 8 }} />
        <Bar dataKey="orders" radius={[6, 6, 0, 0]} maxBarSize={48} animationDuration={400}>
          {data.map((entry, index) => (
            <Cell key={index} fill="url(#barGradient)" opacity={entry.orders === maxOrders ? 1 : 0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
