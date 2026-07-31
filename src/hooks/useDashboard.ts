import { trpc } from "@/lib/trpc";
import { useAuth } from "./useAuth";

export interface DashboardKPIs {
  totalItems: number;
  totalItemsGrowth: number;
  activeSuppliers: number;
  activeSuppliersGrowth: number;
  totalOrders: number;
  totalOrdersGrowth: number;
  orderValue?: number;
}

export interface MonthlyOrder {
  month: string;
  orders: number;
}

export interface CategoryDistribution {
  name: string;
  value: number;
  percentage: number;
}

export interface TopItem {
  productId: string;
  productName: string;
  orderCount: number;
  stockStatus: "in_stock" | "low_stock" | "critical" | "out_of_stock";
}

export interface DashboardAlert {
  productName: string;
  qty: number;
  minimumLevel: number;
  unitName: string | null;
}

export interface DashboardData {
  kpis: DashboardKPIs;
  monthlyOrders: MonthlyOrder[];
  categoryDistribution: CategoryDistribution[];
  topItems: TopItem[];
  alerts: {
    critical: DashboardAlert[];
    warning: DashboardAlert[];
  };
}

export function useDashboard() {
  const { user, isAuthenticated, isElevated } = useAuth();

  const { data, isLoading, isFetching } = trpc.report.dashboardData.useQuery(
    { includeValuation: isElevated },
    {
      enabled: isAuthenticated,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
      placeholderData: (prev) => prev,
    }
  );

  return {
    data: data as DashboardData | undefined,
    isLoading,
    isRefetching: isFetching && !isLoading,
    isAdmin: user?.role === "ADMIN",
  };
}
