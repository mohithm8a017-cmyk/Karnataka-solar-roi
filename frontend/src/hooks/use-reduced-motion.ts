"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
}

/** True when the user prefers reduced motion. Server snapshot is `false`; client corrects after hydration. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
