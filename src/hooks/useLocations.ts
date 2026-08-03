import { trpc } from "@/lib/trpc";

export interface Location {
  id: string;
  name: string;
}

export function useLocations() {
  const { data, isLoading } = trpc.location.getAll.useQuery(
    { limit: 1000, columns: ["id", "name"] },
    {
      staleTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    }
  );

  return {
    locations: (data?.results ?? []) as Location[],
    isLoading,
  };
}
