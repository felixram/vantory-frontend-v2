"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClipboardCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/useAuth";

/**
 * CountEntryPage — a TOP-LEVEL route (outside the `(app)/` group, so it
 * renders without the authenticated app shell/sidebar) for magic-link
 * entry into the weekly inventory count. Mirrors the pattern of /login.
 *
 * Flow:
 * 1. `?token=xyz` present -> validate it via trpc.auth.validateMagicLink,
 *    which sets the auth cookie server-side. On success, refetch
 *    trpc.auth.current so the rest of the app picks up the new session,
 *    then land on the real tally page at /count.
 * 2. No token, already authenticated -> straight to /count.
 * 3. No token, not authenticated -> /login.
 *
 * Wrapped in Suspense because useSearchParams requires a Suspense boundary
 * for this route to be eligible for static optimization at build time.
 */
export default function CountEntryPage() {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <CountEntryContent />
    </Suspense>
  );
}

function CountEntryContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();
  const utils = trpc.useUtils();
  const { isLoading: authLoading, isAuthenticated } = useAuth();

  const [status, setStatus] = useState<"validating" | "error" | "idle">(token ? "validating" : "idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasStarted = useRef(false);

  const validateMagicLink = trpc.auth.validateMagicLink.useMutation({
    onSuccess: async () => {
      // Cookie has been set server-side — refetch the current-user query so
      // the rest of the app (including the (app) layout's auth gate) picks
      // up the now-authenticated session before we navigate into it.
      await utils.auth.current.refetch();
      router.replace("/count");
    },
    onError: (err) => {
      setStatus("error");
      setErrorMessage(err.message || "This link has expired. Contact your admin for a new link.");
    },
  });

  // Kick off validation exactly once when a token is present.
  useEffect(() => {
    if (token && !hasStarted.current) {
      hasStarted.current = true;
      setStatus("validating");
      validateMagicLink.mutate({ token });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // No token: route based on whatever auth state already exists.
  useEffect(() => {
    if (!token && !authLoading) {
      router.replace(isAuthenticated ? "/count" : "/login");
    }
  }, [token, authLoading, isAuthenticated, router]);

  if (status === "error") {
    const isExpired = errorMessage?.toLowerCase().includes("expired");
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950 px-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10">
          <ClipboardCheck className="h-8 w-8 text-red-400" />
        </div>
        <div className="text-center">
          <h2 className="text-lg font-semibold text-white">{isExpired ? "Link expired" : "Link invalid"}</h2>
          <p className="mt-1 text-sm text-zinc-400">{errorMessage}</p>
        </div>
      </div>
    );
  }

  return <FullPageSpinner label={status === "validating" ? "Logging you in..." : "Redirecting..."} />;
}

function FullPageSpinner({ label }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-cyan-400" />
      {label && <p className="text-sm text-zinc-400">{label}</p>}
    </div>
  );
}
