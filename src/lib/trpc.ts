import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import type { AppRouter } from "../../../server/src";

export const trpc = createTRPCReact<AppRouter>();

export const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/trpc",
      async fetch(url, options) {
        return fetch(url, {
          ...options,
          credentials: "include", // send/receive the httpOnly auth cookie
        });
      },
    }),
  ],
});
