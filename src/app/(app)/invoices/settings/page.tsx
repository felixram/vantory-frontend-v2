import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { MapPin, Settings } from "lucide-react";
import { createServerTrpc } from "@/lib/trpc-server";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { CopyableText } from "@/components/ui/copyable-text";
import { InvoiceConfigForm } from "@/components/invoices/InvoiceConfigForm";

const ELEVATED_ROLES = new Set(["ADMIN", "MANAGER"]);

// No searchParams/dynamic route segment on this page to implicitly signal
// per-request rendering (unlike every sibling page in this feature), so
// Next tries to statically prerender it and fails on cookies() access
// inside createServerTrpc() — force dynamic explicitly instead.
export const dynamic = "force-dynamic";

export default async function InvoiceSettingsPage() {
  const trpc = createServerTrpc();

  let currentUser;
  try {
    currentUser = await trpc.auth.current.query();
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  if (!ELEVATED_ROLES.has(currentUser.role)) {
    redirect("/invoices");
  }

  const config = await trpc.invoice.getConfig.query();

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-4">
        <DetailBackButton fallbackHref="/invoices" />
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-600/10">
            <Settings className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">Invoice Settings</h1>
            <p className="text-sm text-zinc-500">Configure invoice ingestion</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-6">
        {/* Location Email Addresses */}
        <div className="rounded-2xl border border-indigo-900/30 bg-zinc-900 p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
              <MapPin className="h-4 w-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base font-medium text-white">Location Email Addresses</h2>
              <p className="text-xs text-zinc-500">Each location has a unique email address for receiving invoices</p>
            </div>
          </div>

          {config.locationEmails && config.locationEmails.length > 0 ? (
            <div className="space-y-2">
              {config.locationEmails.map((loc: (typeof config.locationEmails)[number]) => (
                <div key={loc.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/50 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                    <span className="shrink-0 text-sm text-zinc-400">{loc.name}</span>
                    <span className="shrink-0 text-zinc-700">—</span>
                    {loc.emailAddress ? (
                      <CopyableText value={loc.emailAddress} label="Email address" className="truncate text-sm font-medium text-indigo-300" />
                    ) : (
                      <span className="truncate text-sm font-medium text-zinc-600">No email configured</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 px-4 py-6 text-center">
              <p className="text-sm text-zinc-500">No locations configured. Create a location to get started.</p>
            </div>
          )}
        </div>

        <InvoiceConfigForm
          initialAutoMatchEnabled={config.autoMatchEnabled}
          initialRequirePoMatch={config.requirePoMatch}
          initialAllowedDomains={config.allowedSenderDomains ?? []}
        />
      </div>
    </div>
  );
}
