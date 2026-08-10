import { trpc } from "@/lib/trpc";

export interface Supplier {
  id: string;
  name: string;
}

export function useSuppliers() {
  const { data, isLoading } = trpc.supplier.getAll.useQuery(
    // Primary suppliers first (then alphabetical within each group) — makes
    // the ones you actually order from faster to find in the picker.
    { limit: 1000, columns: ["id", "name"], sortByType: "asc" },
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
