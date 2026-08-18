import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import type { inferRouterOutputs } from "@trpc/server";
import type { appRouter } from "server-v2/src/server/routers/index.ts";
type AppRouter = typeof appRouter;

// Ambient, minimal — Clerk's own global Window augmentation isn't reliably
// picked up from this file's import graph alone.
declare global {
  interface Window {
    Clerk?: {
      session?: {
        getToken: () => Promise<string | null>;
      };
    };
  }
}

export const trpc = createTRPCReact<AppRouter>();

export type RouterOutputs = inferRouterOutputs<AppRouter>;

export const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002/trpc",
      async fetch(url, options) {
        // server-v2 is a separate origin from this app, so we can't rely on
        // Clerk's session cookie reaching it — attach the session token as a
        // Bearer header instead (Clerk's documented cross-origin pattern).
        // window.Clerk is populated once ClerkProvider has loaded; requests
        // fired before that (rare, very early paint) go out unauthenticated
        // and the backend correctly treats them as such.
        const token = await window.Clerk?.session?.getToken();
        return fetch(url, {
          ...options,
          headers: {
            ...options?.headers,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
      },
    }),
  ],
});
