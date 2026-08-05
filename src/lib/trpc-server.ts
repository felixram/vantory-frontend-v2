import "server-only";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { cookies } from "next/headers";
import type { AppRouter } from "../../../server-v2/src";

/**
 * Vanilla (non-React) tRPC client for Server Components — forwards the
 * incoming request's cookies so the backend sees the same auth session
 * the browser has. Never import this from a "use client" file.
 */
export function createServerTrpc() {
  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002/trpc",
        async headers() {
          return { cookie: (await cookies()).toString() };
        },
      }),
    ],
  });
}
