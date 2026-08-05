import { trpc } from "@/lib/trpc";

export interface Supplier {
  id: string;
  name: string;
}

export function useSuppliers() {
  const { data, isLoading } = trpc.supplier.getAll.useQuery(
    { limit: 1000, columns: ["id", "name"] },
    {
      staleTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    }
  );

  return {
    suppliers: (data?.results ?? []) as Supplier[],
    isLoading,
  };
}
