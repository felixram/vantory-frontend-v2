"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Sparkles } from "lucide-react";
import { Toaster } from "sonner";
import { Sidebar } from "@/components/layout/Sidebar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { useDemoMode } from "@/hooks/useDemoMode";
import { LocationProvider } from "@/hooks/useSelectedLocation";

// Route protection (redirecting an unauthenticated visitor) happens
// server-side in proxy.ts before this ever renders — no client-side
// loading/redirect gate needed here anymore. /demo/* is the one exception:
// proxy.ts marks it public and rewrites it to these same routes, so the
// banner below is the only visible sign a visitor is in read-only mode.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const isDemoMode = useDemoMode();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <LocationProvider>
      <Toaster theme="dark" richColors position="top-right" />
      {isDemoMode && (
        <div className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-amber-500/15 px-4 py-2 text-center text-xs font-medium text-amber-300 sm:text-sm">
          <Sparkles className="h-3.5 w-3.5 flex-shrink-0" />
          <span>You&apos;re viewing a read-only demo with sample data — nothing you do here is saved.</span>
          <Link href="/sign-in" className="flex-shrink-0 underline underline-offset-2 hover:text-amber-200">
            Sign up for real
          </Link>
        </div>
      )}
      <div className="flex min-h-screen bg-zinc-950">
        {/* Desktop sidebar — hidden on mobile */}
        <div className="hidden h-screen sticky top-0 md:block">
          <Sidebar />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile sidebar drawer + its trigger, grouped under one Sheet so
              Radix can restore focus to the trigger when the drawer closes */}
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-800/60 bg-zinc-950/95 px-4 backdrop-blur-xl md:hidden">
              <div className="flex items-center gap-3">
                <SheetTrigger asChild>
                  <button className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800/50 hover:text-white">
                    <Menu className="h-5 w-5" />
                    <span className="sr-only">Open menu</span>
                  </button>
                </SheetTrigger>

                <div className="flex items-center gap-2">
                  <div className="relative flex h-7 w-7 items-center justify-center">
                    <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-500/20 to-cyan-600/5" />
                    <div className="absolute inset-[1px] rounded-[7px] bg-zinc-950" />
                    <span className="relative font-mono text-xs font-bold text-cyan-400">V</span>
                  </div>
                  <span className="text-base font-semibold text-white">Vantory</span>
                </div>
              </div>

              {user && (
                <div className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center">
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-500/20 to-cyan-600/5" />
                  <div className="absolute inset-[1px] rounded-[7px] bg-zinc-900" />
                  <span className="relative font-mono text-xs font-bold text-cyan-300">
                    {user.name?.charAt(0).toUpperCase() || "U"}
                  </span>
                </div>
              )}
            </header>

            <SheetContent side="left" className="w-64 border-zinc-800 bg-zinc-950 p-0">
              <Sidebar onNavigate={() => setSidebarOpen(false)} />
            </SheetContent>
          </Sheet>

          <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </LocationProvider>
  );
}
