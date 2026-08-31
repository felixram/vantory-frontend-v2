"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useLocations } from "@/hooks/useLocations";
import { useSuppliers } from "@/hooks/useSuppliers";
import { FilterSelect } from "@/components/products/FilterSelect";
import { LocationLockedBadge } from "@/components/shared/LocationLockedBadge";
import { ORDER_STATUSES } from "@/types/purchaseOrder";

const STATUS_LABELS: Record<(typeof ORDER_STATUSES)[number], string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending Approval",
  APPROVED: "Approved",
  ORDERED: "Ordered",
  PARTIALLY_RECEIVED: "Partially Received",
  RECEIVED: "Received",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

const STATUS_OPTIONS = ORDER_STATUSES.map((status) => ({ id: status, name: STATUS_LABELS[status] }));

interface POSummaryFiltersProps {
  status: string;
  supplier: string;
  location: string;
  currency: string;
  availableCurrencies: string[];
  lockedLocationName?: string | null;
}

export function POSummaryFilters({
  status,
  supplier,
  location,
  currency,
  availableCurrencies,
  lockedLocationName,
}: POSummaryFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isElevated } = useAuth();
  const { locations } = useLocations();
  const { suppliers } = useSuppliers();

  function updateParams(next: { status?: string; supplier?: string; location?: string; currency?: string }) {
    const params = new URLSearchParams({
      ...(status && { status }),
      ...(supplier && { supplier }),
      ...(location && { location }),
      ...(currency && { currency }),
      ...next,
    });
    for (const key of ["status", "supplier", "location", "currency"]) {
      if (!params.get(key)) params.delete(key);
    }
    router.replace(`${pathname}?${params.toString()}`);
  }

  const currencyOptions = availableCurrencies.map((c) => ({ id: c, name: c }));

  return (
    <div className="flex flex-wrap items-center gap-3">
      <FilterSelect label="Statuses" value={status} options={STATUS_OPTIONS} onChange={(id) => updateParams({ status: id })} />
      <FilterSelect label="Suppliers" value={supplier} options={suppliers} onChange={(id) => updateParams({ supplier: id })} />
      {availableCurrencies.length > 1 && (
        <FilterSelect
          label="Currency"
          value={currency}
          options={currencyOptions}
          onChange={(id) => updateParams({ currency: id })}
        />
      )}

      {isElevated &&
        (lockedLocationName ? (
          <LocationLockedBadge locationName={lockedLocationName} />
        ) : (
          <FilterSelect label="Locations" value={location} options={locations} onChange={(id) => updateParams({ location: id })} />
        ))}
    </div>
  );
}
