import { trpc } from "@/lib/trpc";

export interface TaxRate {
  id: string;
  name: string;
}

export function useTaxRates() {
  const { data, isLoading } = trpc.taxRate.getAll.useQuery(
    { limit: 1000 },
    {
      staleTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    }
  );

  return {
    taxRates: (data?.results ?? []) as TaxRate[],
    isLoading,
  };
}
