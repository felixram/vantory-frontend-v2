"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Shield, SlidersHorizontal, Plus, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

interface InvoiceConfigFormProps {
  initialAutoMatchEnabled: boolean;
  initialRequirePoMatch: boolean;
  initialAllowedDomains: string[];
}

const DOMAIN_PATTERN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z]{2,})+$/;

export function InvoiceConfigForm({ initialAutoMatchEnabled, initialRequirePoMatch, initialAllowedDomains }: InvoiceConfigFormProps) {
  const router = useRouter();

  const [autoMatchEnabled, setAutoMatchEnabled] = useState(initialAutoMatchEnabled);
  const [requirePoMatch, setRequirePoMatch] = useState(initialRequirePoMatch);
  const [allowedDomains, setAllowedDomains] = useState(initialAllowedDomains);
  const [newDomain, setNewDomain] = useState("");

  const updateMutation = trpc.invoice.updateConfig.useMutation({
    onSuccess: () => {
      toast.success("Settings saved");
      router.refresh();
    },
    onError: (err) => toast.error(err.message || "Failed to save settings"),
  });

  const handleAddDomain = useCallback(() => {
    const domain = newDomain.trim().toLowerCase();
    if (!domain) return;
    if (!DOMAIN_PATTERN.test(domain)) {
      toast.error("Invalid domain format (e.g. example.com)");
      return;
    }
    if (allowedDomains.includes(domain)) {
      toast.error("Domain already added");
      return;
    }
    setAllowedDomains((prev) => [...prev, domain]);
    setNewDomain("");
  }, [newDomain, allowedDomains]);

  const handleRemoveDomain = useCallback((domain: string) => {
    setAllowedDomains((prev) => prev.filter((d) => d !== domain));
  }, []);

  const hasChanges =
    autoMatchEnabled !== initialAutoMatchEnabled ||
    requirePoMatch !== initialRequirePoMatch ||
    JSON.stringify(allowedDomains) !== JSON.stringify(initialAllowedDomains);

  function handleSave() {
    updateMutation.mutate({
      auto_match_enabled: autoMatchEnabled,
      require_po_match: requirePoMatch,
      allowed_sender_domains: allowedDomains,
    });
  }

  return (
    <>
      {/* Sender Whitelist */}
      <div className="rounded-2xl border border-indigo-900/30 bg-zinc-900 p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
            <Shield className="h-4 w-4 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-base font-medium text-white">Sender Whitelist</h2>
            <p className="text-xs text-zinc-500">Restrict which domains can send invoices. Leave empty to allow all.</p>
          </div>
        </div>

        {allowedDomains.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {allowedDomains.map((domain) => (
              <span key={domain} className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-3 py-1 text-sm text-indigo-300 ring-1 ring-indigo-500/20">
                {domain}
                <button
                  type="button"
                  onClick={() => handleRemoveDomain(domain)}
                  className="flex h-4 w-4 items-center justify-center rounded-full text-indigo-400 transition-colors hover:bg-indigo-500/20 hover:text-indigo-300"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <input
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            placeholder="example.com"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddDomain();
              }
            }}
            className="h-10 w-full max-w-xs rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-indigo-500/50"
          />
          <button
            type="button"
            onClick={handleAddDomain}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/50 px-3.5 text-sm font-medium text-zinc-300 transition-colors duration-150 hover:bg-zinc-800 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>

      {/* Matching Settings */}
      <div className="rounded-2xl border border-indigo-900/30 bg-zinc-900 p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
            <SlidersHorizontal className="h-4 w-4 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-base font-medium text-white">Matching Settings</h2>
            <p className="text-xs text-zinc-500">Configure how invoices are matched to products and purchase orders</p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-zinc-300">Auto-match products</p>
              <p className="mt-0.5 text-xs text-zinc-600">Automatically match invoice line items to existing products</p>
            </div>
            <button
              type="button"
              onClick={() => setAutoMatchEnabled((v) => !v)}
              role="switch"
              aria-checked={autoMatchEnabled}
              className={cn(
                "relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
                autoMatchEnabled ? "bg-indigo-500" : "bg-zinc-700"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                  autoMatchEnabled ? "translate-x-4" : "translate-x-0"
                )}
              />
            </button>
          </div>

          <div className="h-px bg-zinc-800" />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-zinc-300">Require PO match</p>
              <p className="mt-0.5 text-xs text-zinc-600">Only process invoices that match an existing purchase order</p>
            </div>
            <button
              type="button"
              onClick={() => setRequirePoMatch((v) => !v)}
              role="switch"
              aria-checked={requirePoMatch}
              className={cn(
                "relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
                requirePoMatch ? "bg-indigo-500" : "bg-zinc-700"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                  requirePoMatch ? "translate-x-4" : "translate-x-0"
                )}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={!hasChanges || updateMutation.isPending}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {updateMutation.isPending ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Saving...
            </>
          ) : (
            "Save Settings"
          )}
        </button>
      </div>
    </>
  );
}
