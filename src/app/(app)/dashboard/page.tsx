"use client";

import { Package, Truck, FileText, TrendingUp, BarChart3, PieChart, Bell } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useDashboard } from "@/hooks/useDashboard";
import { formatCurrency } from "@/lib/dashboardHelpers";
import { KPICard } from "@/components/dashboard/KPICard";
import { DashboardPanel } from "@/components/dashboard/DashboardPanel";
import { MonthlyOrdersChart } from "@/components/dashboard/MonthlyOrdersChart";
import { CategoryPieChart } from "@/components/dashboard/CategoryPieChart";
import { TopItemsList } from "@/components/dashboard/TopItemsList";
import { AlertsSection } from "@/components/dashboard/AlertsSection";

function KPISkeleton() {
  return (
    <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/60 p-6">
      <div className="h-3 w-24 animate-pulse rounded bg-zinc-800" />
      <div className="mt-4 h-8 w-16 animate-pulse rounded bg-zinc-800" />
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex h-[250px] items-center justify-center rounded-2xl border border-zinc-800/60 bg-zinc-900/60">
      <div className="h-8 w-8 animate-pulse rounded-lg bg-zinc-800" />
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isAdmin } = useDashboard();

  const kpis = data?.kpis;
  const alertCount = (data?.alerts.critical.length ?? 0) + (data?.alerts.warning.length ?? 0);

  return (
    <div className="min-h-screen space-y-8 p-6 lg:p-8 animate-in fade-in duration-300">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
          <TrendingUp className="h-5 w-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Dashboard</h1>
          <p className="text-sm text-zinc-500">
            {user ? `Welcome back, ${user.name}` : "Inventory performance overview"}
          </p>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading || !kpis ? (
          <>
            <KPISkeleton />
            <KPISkeleton />
            <KPISkeleton />
            <KPISkeleton />
          </>
        ) : (
          <>
            <KPICard
              index={0}
              title="Total Items"
              value={kpis.totalItems.toLocaleString()}
              icon={Package}
              change={
                kpis.totalItemsGrowth !== 0
                  ? { value: kpis.totalItemsGrowth, label: "vs last month", isPositive: kpis.totalItemsGrowth >= 0 }
                  : undefined
              }
            />
            <KPICard
              index={1}
              title="Active Suppliers"
              value={kpis.activeSuppliers.toLocaleString()}
              icon={Truck}
              change={
                kpis.activeSuppliersGrowth !== 0
                  ? { value: kpis.activeSuppliersGrowth, label: "vs last month", isPositive: kpis.activeSuppliersGrowth >= 0 }
                  : undefined
              }
            />
            <KPICard
              index={2}
              title="Total Orders"
              value={kpis.totalOrders.toLocaleString()}
              icon={FileText}
              change={
                kpis.totalOrdersGrowth !== 0
                  ? { value: kpis.totalOrdersGrowth, label: "vs last month", isPositive: kpis.totalOrdersGrowth >= 0 }
                  : undefined
              }
            />
            <KPICard
              index={3}
              title="Stock Value"
              value={isAdmin && kpis.orderValue !== undefined ? formatCurrency(kpis.orderValue, data?.currency) : "—"}
              icon={TrendingUp}
            />
          </>
        )}
      </div>

      {/* Panels grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {isLoading || !data ? (
          <>
            <PanelSkeleton />
            <PanelSkeleton />
          </>
        ) : (
          <>
            <DashboardPanel index={4} title="Monthly Orders" subtitle="Order volume over the last 6 months" icon={BarChart3}>
              <MonthlyOrdersChart data={data.monthlyOrders} />
            </DashboardPanel>
            <DashboardPanel index={5} title="Inventory by Category" subtitle="Distribution of items across categories" icon={PieChart}>
              <CategoryPieChart data={data.categoryDistribution} />
            </DashboardPanel>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {isLoading || !data ? (
          <>
            <PanelSkeleton />
            <PanelSkeleton />
          </>
        ) : (
          <>
            <DashboardPanel index={6} title="Top Items" subtitle="Most frequently ordered items" icon={TrendingUp}>
              <TopItemsList items={data.topItems} />
            </DashboardPanel>
            <DashboardPanel
              index={7}
              title="Alerts & Notifications"
              subtitle="Important updates and low stock alerts"
              icon={Bell}
              action={
                alertCount > 0 ? (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-500/20 px-2 text-xs font-bold text-rose-400">
                    {alertCount}
                  </span>
                ) : undefined
              }
            >
              <AlertsSection critical={data.alerts.critical} warning={data.alerts.warning} />
            </DashboardPanel>
          </>
        )}
      </div>
    </div>
  );
}
