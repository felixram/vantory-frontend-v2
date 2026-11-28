import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink, type TRPCLink } from "@trpc/client";
import type { inferRouterOutputs } from "@trpc/server";
import type { appRouter } from "server-v2/src/server/routers/index.ts";
import { demoLink } from "@/lib/demo/link";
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

/**
 * In demo mode (see proxy.ts / providers.tsx), every `trpc.x.y.useQuery()`/
 * `.useMutation()` call in the app resolves through demoLink's in-process
 * fixtures instead of a real network request — no backend, no database.
 * `isDemoMode` is read from the vantory_demo cookie server-side (root
 * layout) and threaded down through providers.tsx, since a client
 * component can't read an httpOnly-adjacent cookie itself reliably on
 * first paint.
 */
export function createTrpcClient(isDemoMode: boolean) {
  const links: TRPCLink<AppRouter>[] = isDemoMode
    ? [demoLink<AppRouter>()]
    : [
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
            // Owner-console pages (src/app/owner-console) are the only callers
            // that ever populate this — a separate, Clerk-independent auth
            // mechanism (see server-v2's utils/ownerAuth.ts), so it's harmless
            // to always check for it here rather than standing up a second
            // trpc client just for that one route.
            const ownerToken =
              typeof window !== "undefined" ? window.localStorage.getItem("vantory_owner_token") : null;
            return fetch(url, {
              ...options,
              headers: {
                ...options?.headers,
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                ...(ownerToken ? { "x-owner-token": ownerToken } : {}),
              },
            });
          },
        }),
      ];

  return trpc.createClient({ links });
}
