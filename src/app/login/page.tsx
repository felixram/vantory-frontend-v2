"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, AlertCircle, Lock, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogin } from "@/hooks/useLogin";

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoggingIn } = useLogin();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      await login(email, password);
      router.push("/dashboard");
    } catch {
      setError("Invalid email or password. Please try again.");
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-zinc-950">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-cyan-500/[0.07] blur-[100px]" />
        <div className="absolute -right-40 bottom-20 h-[400px] w-[400px] rounded-full bg-cyan-600/[0.05] blur-[80px]" />
        <div className="absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/[0.03] blur-[60px]" />

        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }}
        />

        {/* Noise texture overlay */}
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />
      </div>

      {/* Navigation back to landing */}
      <div
        className="relative z-10 px-6 py-6 lg:px-8 animate-in fade-in slide-in-from-top-4 duration-500"
        style={{ animationFillMode: "both" }}
      >
        <Link href="/" className="group inline-flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-cyan-500/30 to-cyan-600/10 transition-all duration-300 group-hover:from-cyan-500/40 group-hover:to-cyan-600/20" />
            <div className="absolute inset-[1px] rounded-[10px] bg-zinc-950" />
            <span className="relative font-mono text-base font-bold text-cyan-400">V</span>
          </div>
          <span className="text-lg font-bold tracking-tight text-white">Vantory</span>
        </Link>
      </div>

      {/* Main content */}
      <div className="relative flex min-h-[calc(100vh-5rem)] items-center justify-center px-6 pb-20 lg:px-8">
        <div
          className="w-full max-w-md animate-in fade-in slide-in-from-bottom-8 duration-700"
          style={{ animationDelay: "100ms", animationFillMode: "both" }}
        >
          {/* Card container */}
          <div className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/80 shadow-2xl shadow-black/50">
            {/* Top accent line */}
            <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

            {/* Hover gradient overlay */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan-500/[0.02] to-transparent" />

            <div className="relative p-8 sm:p-10">
              {/* Header */}
              <div
                className="mb-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500"
                style={{ animationDelay: "200ms", animationFillMode: "both" }}
              >
                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Welcome Back
                </h1>
                <p className="mt-2 text-sm text-zinc-400">
                  Sign in to your account to continue
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Error message */}
                {error && (
                  <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.08] p-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500/20">
                      <AlertCircle className="h-3 w-3 text-red-400" />
                    </div>
                    <p className="text-sm leading-relaxed text-red-300">{error}</p>
                  </div>
                )}

                {/* Email field */}
                <div
                  className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500"
                  style={{ animationDelay: "300ms", animationFillMode: "both" }}
                >
                  <label htmlFor="email" className="block text-sm font-medium text-zinc-300">
                    Email
                  </label>
                  <div className="relative">
                    <div
                      className={cn(
                        "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200",
                        focusedField === "email" ? "text-cyan-400" : "text-zinc-500"
                      )}
                    >
                      <Mail className="h-4 w-4" />
                    </div>
                    <input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={() => setFocusedField("email")}
                      onBlur={() => setFocusedField(null)}
                      required
                      className={cn(
                        "w-full rounded-xl border bg-zinc-900/50 py-3.5 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-all duration-200",
                        focusedField === "email"
                          ? "border-cyan-500/50 ring-2 ring-cyan-500/20"
                          : "border-zinc-800 hover:border-zinc-700"
                      )}
                    />
                  </div>
                </div>

                {/* Password field */}
                <div
                  className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500"
                  style={{ animationDelay: "400ms", animationFillMode: "both" }}
                >
                  <label htmlFor="password" className="block text-sm font-medium text-zinc-300">
                    Password
                  </label>
                  <div className="relative">
                    <div
                      className={cn(
                        "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200",
                        focusedField === "password" ? "text-cyan-400" : "text-zinc-500"
                      )}
                    >
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setFocusedField("password")}
                      onBlur={() => setFocusedField(null)}
                      required
                      className={cn(
                        "w-full rounded-xl border bg-zinc-900/50 py-3.5 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-all duration-200",
                        focusedField === "password"
                          ? "border-cyan-500/50 ring-2 ring-cyan-500/20"
                          : "border-zinc-800 hover:border-zinc-700"
                      )}
                    />
                  </div>
                  <div className="flex justify-end pt-1">
                    <Link
                      href="/forgot-password"
                      className="text-sm text-cyan-400 transition-colors hover:text-cyan-300"
                    >
                      Forgot password?
                    </Link>
                  </div>
                </div>

                {/* Submit button */}
                <div
                  className="pt-2 animate-in fade-in slide-in-from-bottom-4 duration-500"
                  style={{ animationDelay: "500ms", animationFillMode: "both" }}
                >
                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className={cn(
                      "group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-6 py-4 text-base font-semibold text-white shadow-xl transition-all duration-300",
                      isLoggingIn
                        ? "cursor-not-allowed bg-zinc-800"
                        : "bg-gradient-to-r from-cyan-500 to-cyan-600 shadow-cyan-500/25 hover:shadow-cyan-500/40"
                    )}
                  >
                    {!isLoggingIn && (
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-cyan-500 opacity-0 transition-opacity group-hover:opacity-100" />
                    )}

                    <span className="relative z-10">
                      {isLoggingIn ? "Signing In..." : "Sign In"}
                    </span>

                    {!isLoggingIn && (
                      <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
                    )}

                    {isLoggingIn && (
                      <div className="relative z-10 h-5 w-5 animate-spin rounded-full border-2 border-zinc-600 border-t-zinc-300" />
                    )}
                  </button>
                </div>
              </form>

              {/* Footer */}
              <div
                className="mt-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500"
                style={{ animationDelay: "600ms", animationFillMode: "both" }}
              >
                <p className="text-sm text-zinc-500">
                  Don&apos;t have an account?{" "}
                  <Link
                    href="/signup"
                    className="font-medium text-cyan-400 transition-colors hover:text-cyan-300"
                  >
                    Create organization
                  </Link>
                </p>
              </div>
            </div>

            {/* Bottom accent line */}
            <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />
          </div>

          {/* Security note */}
          <p
            className="mt-6 text-center text-xs text-zinc-600 animate-in fade-in duration-500"
            style={{ animationDelay: "700ms", animationFillMode: "both" }}
          >
            Protected by enterprise-grade encryption
          </p>
        </div>
      </div>
    </div>
  );
}
