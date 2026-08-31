import { trpc } from "@/lib/trpc";

export interface Supplier {
  id: string;
  name: string;
  minimum_order_amount: number | null;
  free_shipping_minimum: number | null;
  shipping_fee: number | null;
  currency: string | null;
}

export function useSuppliers() {
  const { data, isLoading } = trpc.supplier.getAll.useQuery(
    // Primary suppliers first (then alphabetical within each group) — makes
    // the ones you actually order from faster to find in the picker.
    //
    // Also pulls the shipping-threshold fields even though most callers only
    // need {id, name} for a Combobox — the PO Create page needs them once a
    // supplier is selected (SupplierOrderThresholds), and reusing this one
    // cached list avoids a second round-trip. Cheap: no joins, 3 nullable
    // numeric columns.
    {
      limit: 1000,
      columns: ["id", "name", "minimum_order_amount", "free_shipping_minimum", "shipping_fee", "currency"],
      sortByType: "asc",
    },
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
