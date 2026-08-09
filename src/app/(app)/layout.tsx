"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import { Toaster } from "sonner";
import { Sidebar } from "@/components/layout/Sidebar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { LocationProvider } from "@/hooks/useSelectedLocation";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-cyan-400" />
      </div>
    );
  }

  return (
    <LocationProvider>
      <Toaster theme="dark" richColors position="top-right" />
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
