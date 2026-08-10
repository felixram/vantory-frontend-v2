"use client";

import { useRef } from "react";

/**
 * Guards against rapid repeated nav clicks firing a fresh navigation
 * request every time (e.g. someone impatiently double/triple-clicking a
 * sidebar link). The first click within a burst is allowed through
 * immediately — this is a leading-edge guard, not a delay, so a normal
 * single click never feels laggy. Ref-based (not state) so two clicks in
 * the same tick can't both read a stale "not yet blocked" value before a
 * state update commits — same reasoning as the isSubmittingRef pattern in
 * useProductForm.ts.
 */
export function useNavigationGuard(cooldownMs = 400) {
  const lastFiredRef = useRef(0);

  return function shouldAllow() {
    const now = Date.now();
    if (now - lastFiredRef.current < cooldownMs) return false;
    lastFiredRef.current = now;
    return true;
  };
}
