"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

/**
 * Owner-console login — a TOP-LEVEL route (outside `(app)/`, outside
 * Clerk's auth.protect() gate, see proxy.ts) for the single app-owner
 * account. Not linked from anywhere in the product; the real security
 * boundary is the credential check + ownerProcedure on the backend, not
 * the URL being unlisted.
 */
export default function OwnerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = trpc.owner.login.useMutation({
    onSuccess: ({ token }) => {
      window.localStorage.setItem("vantory_owner_token", token);
      router.push("/owner-console");
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10">
            <Lock className="h-6 w-6 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">Owner Console</h1>
            <p className="text-sm text-zinc-500">Cross-tenant usage &amp; cost tracking</p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            login.mutate({ email, password });
          }}
          className="space-y-4 rounded-2xl border border-zinc-800/60 bg-zinc-900/30 p-6"
        >
          <div className="space-y-2">
            <label htmlFor="owner-email" className="text-sm font-medium text-zinc-300">
              Email
            </label>
            <input
              id="owner-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="owner-password" className="text-sm font-medium text-zinc-300">
              Password
            </label>
            <input
              id="owner-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50"
            />
          </div>

          {login.isError && (
            <p className="text-sm text-rose-400">{login.error.message || "Invalid credentials"}</p>
          )}

          <button
            type="submit"
            disabled={login.isPending}
            className={cn(
              "h-10 w-full rounded-xl bg-cyan-500 text-sm font-medium text-zinc-950 transition-colors duration-150 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            )}
          >
            {login.isPending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
