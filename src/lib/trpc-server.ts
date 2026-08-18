import "server-only";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { auth } from "@clerk/nextjs/server";
import type { appRouter } from "server-v2/src/server/routers/index.ts";
type AppRouter = typeof appRouter;

/**
 * Vanilla (non-React) tRPC client for Server Components — attaches the
 * current Clerk session as a Bearer token so server-v2 (a separate origin)
 * sees the same auth session this app has. Never import this from a
 * "use client" file.
 */
export function createServerTrpc() {
  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002/trpc",
        async headers() {
          const { getToken } = await auth();
          const token = await getToken();
          return token ? { Authorization: `Bearer ${token}` } : {};
        },
      }),
    ],
  });
}
