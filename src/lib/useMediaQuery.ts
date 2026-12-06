"use client";

import { useSyncExternalStore } from "react";

/** Devuelve si la media query coincide. En el servidor devuelve `null` (aún no se sabe). */
export function useMediaQuery(query: string): boolean | null {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => null,
  );
}

/** Ratón u otro puntero preciso con hover: escritorio. */
export const FINE_POINTER = "(hover: hover) and (pointer: fine)";
