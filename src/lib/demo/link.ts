/**
 * The browser-side tRPC link used in demo mode: a terminating link (never
 * calls `next`) that resolves every operation in-process via resolver.ts —
 * no HTTP request is ever made, so there's no network call and no database
 * behind it, by construction.
 */

import { observable } from "@trpc/server/observable";
import { TRPCClientError, type TRPCLink } from "@trpc/client";
import type { AnyRouter } from "@trpc/server";
import { resolveDemoOperation } from "./resolver";

export function demoLink<TRouter extends AnyRouter>(): TRPCLink<TRouter> {
  return () => {
    return ({ op }) => {
      return observable((observer) => {
        let cancelled = false;

        Promise.resolve()
          .then(() => resolveDemoOperation({ path: op.path, type: op.type, input: op.input }))
          .then((data) => {
            if (cancelled) return;
            observer.next({ result: { type: "data", data } });
            observer.complete();
          })
          .catch((err) => {
            if (cancelled) return;
            observer.error(err instanceof TRPCClientError ? err : TRPCClientError.from(err));
          });

        return () => {
          cancelled = true;
        };
      });
    };
  };
}
