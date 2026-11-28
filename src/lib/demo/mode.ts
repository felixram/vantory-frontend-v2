/**
 * Single source of truth for the demo-mode cookie name — set by proxy.ts on
 * every request under /demo/*, read by the root layout (server-side, via
 * next/headers) and by trpc-server.ts (also server-side) to decide whether
 * to serve real data or the in-memory fixtures in resolver.ts.
 */
export const DEMO_MODE_COOKIE = "vantory_demo";
