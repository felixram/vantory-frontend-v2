"use client";

import { createContext, useContext } from "react";

const DemoModeContext = createContext(false);

/** Set once, server-side, from the vantory_demo cookie — see providers.tsx. */
export function DemoModeProvider({ value, children }: { value: boolean; children: React.ReactNode }) {
  return <DemoModeContext.Provider value={value}>{children}</DemoModeContext.Provider>;
}

/** True when the current page is being served under /demo — read-only, no real backend. */
export function useDemoMode(): boolean {
  return useContext(DemoModeContext);
}
