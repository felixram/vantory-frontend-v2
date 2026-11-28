import "server-only";
import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import type { appRouter } from "server-v2/src/server/routers/index.ts";
import { DEMO_MODE_COOKIE } from "@/lib/demo/mode";
import { resolveDemoOperation } from "@/lib/demo/resolver";
type AppRouter = typeof appRouter;

/**
 * Vanilla (non-React) tRPC client for Server Components — attaches the
 * current Clerk session as a Bearer token so server-v2 (a separate origin)
 * sees the same auth session this app has. Never import this from a
 * "use client" file.
 *
 * In demo mode (vantory_demo cookie, set by proxy.ts for /demo/*), every
 * page that would otherwise pre-fetch via this client instead resolves
 * in-process against resolver.ts's fixtures — same call sites
 * (`trpc.x.y.query(...)`), no real network/DB involved.
 *
 * Deliberately synchronous (every call site does `createServerTrpc().x.y
 * .query(...)` with no `await` on the factory itself) even though the
 * demo-mode check needs `cookies()`, which is itself async in this Next.js
 * version — so the cookie read is deferred into the proxy's leaf
 * query/mutate functions (already async) rather than the factory.
 */
export function createServerTrpc() {
  const realClient = createTRPCClient<AppRouter>({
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

  // Mirrors the real client's proxy shape (`trpc.router.procedure.query(x)`)
  // closely enough for every call site in this codebase, via a Proxy so no
  // caller needs special-casing for demo mode.
  return makeDotPathProxy(realClient) as unknown as ReturnType<typeof createTRPCClient<AppRouter>>;
}

async function isDemoMode() {
  return (await cookies()).get(DEMO_MODE_COOKIE)?.value === "1";
}

/**
 * Turns `proxy.inventoryCount.getSuggestedPOs.query(x)` into either a call
 * through to the real client at the same path, or (in demo mode) straight
 * into resolver.ts — checked fresh on every call, not just once at
 * creation, since the same client instance is handed out regardless of
 * mode.
 */
function makeDotPathProxy(realClient: unknown, segments: string[] = []): unknown {
  return new Proxy(
    {},
    {
      get(_target, prop: string) {
        if (prop === "query" || prop === "mutate") {
          const path = segments.join(".");
          return async (input: unknown) => {
            if (await isDemoMode()) {
              if (prop === "mutate") {
                throw TRPCClientError.from(
                  new Error("This is a read-only demo — changes aren't saved. Sign up to make changes for real."),
                );
              }
              return resolveDemoOperation({ path, type: "query", input });
            }
            // Walk the real client down the same path and invoke it there.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            let real: any = realClient;
            for (const segment of segments) real = real[segment];
            return real[prop](input);
          };
        }
        return makeDotPathProxy(realClient, [...segments, prop]);
      },
    },
  );
}
