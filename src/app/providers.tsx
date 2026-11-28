"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { trpc, createTrpcClient } from "@/lib/trpc";
import { DemoModeProvider } from "@/hooks/useDemoMode";

export function Providers({ children, isDemoMode = false }: { children: React.ReactNode; isDemoMode?: boolean }) {
  // Built once per mode via lazy useState initializer, not useMemo — this
  // must never silently swap out from under an already-mounted query
  // client, and isDemoMode is only ever set once per page load (from a
  // server-read cookie), never toggled client-side.
  const [trpcClient] = useState(() => createTrpcClient(isDemoMode));
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: 0,
          },
        },
      })
  );

  return (
    <DemoModeProvider value={isDemoMode}>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </trpc.Provider>
    </DemoModeProvider>
  );
}
