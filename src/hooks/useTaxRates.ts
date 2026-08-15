import { trpc } from "@/lib/trpc";

export interface TaxRate {
  id: string;
  /** Formatted as "Name (rate%)" for picker display — see below. */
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

  const taxRates: TaxRate[] = (data?.results ?? []).map((rate) => ({
    id: rate.id,
    name: `${rate.name} (${rate.rate}%)`,
  }));

  return {
    taxRates,
    isLoading,
  };
}
