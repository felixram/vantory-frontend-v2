import { trpc } from "@/lib/trpc";

export interface Category {
  id: string;
  name: string;
}

export function useCategories() {
  const { data, isLoading } = trpc.category.getAll.useQuery(
    { limit: 1000 },
    {
      staleTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    }
  );

  return {
    categories: (data?.results ?? []) as Category[],
    isLoading,
  };
}
