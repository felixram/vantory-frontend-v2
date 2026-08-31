import { redirect } from "next/navigation";
import { TRPCClientError } from "@trpc/client";
import { Settings } from "lucide-react";
import { createServerTrpc } from "@/lib/trpc-server";
import { DetailBackButton } from "@/components/ui/detail-back-button";
import { OrgSettingsForm } from "@/components/settings/OrgSettingsForm";

// No dynamic segment / searchParams to signal per-request rendering, so
// force it (cookies() is read inside createServerTrpc) — same reason as the
// invoice settings page.
export const dynamic = "force-dynamic";

export default async function OrgSettingsPage() {
  const trpc = createServerTrpc();

  let currentUser;
  let settings;
  try {
    currentUser = await trpc.auth.current.query();
    if (currentUser.role !== "ADMIN") {
      redirect("/dashboard");
    }
    settings = await trpc.tenant.getSettings.query();
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
      redirect("/sign-in");
    }
    throw error;
  }

  return (
    <div className="min-h-screen space-y-6 p-6 lg:p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-4">
        <DetailBackButton fallbackHref="/dashboard" />
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10">
            <Settings className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">Organization Settings</h1>
            <p className="text-sm text-zinc-500">{settings.name}</p>
          </div>
        </div>
      </div>

      <OrgSettingsForm initialDefaultCurrency={settings.default_currency} />
    </div>
  );
}
