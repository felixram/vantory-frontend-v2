"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Coins } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

interface OrgSettingsFormProps {
  initialDefaultCurrency: string;
}

export function OrgSettingsForm({ initialDefaultCurrency }: OrgSettingsFormProps) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [defaultCurrency, setDefaultCurrency] = useState(initialDefaultCurrency);

  const updateMutation = trpc.tenant.updateSettings.useMutation({
    onSuccess: () => {
      toast.success("Settings saved");
      // The tenant default currency is read app-wide via auth.current.
      utils.auth.current.invalidate();
      router.refresh();
    },
    onError: (err) => toast.error(err.message || "Failed to save settings"),
  });

  const hasChanges = defaultCurrency !== initialDefaultCurrency;

  return (
    <div className="max-w-md rounded-2xl border border-zinc-800/60 bg-zinc-900/40 p-5">
      <div className="mb-4 flex items-center gap-2">
        <Coins className="h-4 w-4 text-cyan-400" />
        <h2 className="text-sm font-medium text-zinc-200">Default currency</h2>
      </div>
      <p className="mb-3 text-xs text-zinc-500">
        Used for inventory valuation and dashboard figures, and as the fallback when a supplier,
        invoice, or purchase order has no currency of its own. Changing it does not convert any
        existing amounts.
      </p>

      <select
        value={defaultCurrency}
        onChange={(e) => setDefaultCurrency(e.target.value)}
        disabled={updateMutation.isPending}
        className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 text-sm text-zinc-200 outline-none transition-colors focus:border-cyan-500 disabled:opacity-50"
      >
        {SUPPORTED_CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} — {c.name}
          </option>
        ))}
      </select>

      <div className="mt-4">
        <button
          type="button"
          onClick={() => updateMutation.mutate({ default_currency: defaultCurrency })}
          disabled={!hasChanges || updateMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-3.5 py-2 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition-all hover:shadow-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {updateMutation.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
