"use client";

import gsap from "gsap";
import type { useRouter } from "next/navigation";
import { world } from "@/lib/world";

/*
 * Transición entre el portafolio y los casos de estudio: fundido a negro mientras las
 * partículas se dispersan; la página nueva aparece desde el negro mientras las suyas se reúnen.
 *
 * El velo (PageVeil) vive en el layout raíz, así que sigue en pantalla durante el cambio de ruta.
 * La página nueva decide cuándo destaparlo (veil.reveal) y un respaldo lo destapa igual.
 */

type Router = ReturnType<typeof useRouter>;

/** Capítulo del portafolio al que volver (la sección del último caso visto). */
const RETURN_KEY = "volver-a";

export const returnTo = {
  set: (sectionId: string) => {
    try {
      sessionStorage.setItem(RETURN_KEY, sectionId);
    } catch {}
  },
  /** Lo lee una sola vez: si recargas el inicio después, empieza desde arriba. */
  take: (): string | null => {
    try {
      const v = sessionStorage.getItem(RETURN_KEY);
      sessionStorage.removeItem(RETURN_KEY);
      return v;
    } catch {
      return null;
    }
  },
};

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const veilEl = () => document.getElementById("page-veil");
let fallback = 0;

export const veil = {
  /** Fundido a negro. */
  cover(duration = 0.75): Promise<void> {
    const el = veilEl();
    if (!el || reduced()) return Promise.resolve();
    gsap.killTweensOf(el);
    el.style.pointerEvents = "auto";
    return new Promise((resolve) => {
      gsap.to(el, { opacity: 1, duration, ease: "power2.in", onComplete: resolve });
    });
  },
  /** Destapa la página nueva. */
  reveal(delay = 0) {
    window.clearTimeout(fallback);
    const el = veilEl();
    if (!el) return;
    gsap.killTweensOf(el);
    gsap.to(el, {
      opacity: 0,
      duration: reduced() ? 0 : 0.9,
      delay,
      ease: "power2.out",
      onComplete: () => void (el.style.pointerEvents = "none"),
    });
  },
};

/**
 * Navega con la transición. `scatter` dispersa las partículas de la página actual
 * (las del mundo usan world.exit; las del fondo de los casos escuchan el evento "page-leave").
 */
export async function navigate(router: Router, href: string) {
  router.prefetch(href);
  if (reduced()) {
    router.push(href);
    return;
  }
  gsap.to(world, { exit: 1, duration: 0.9, ease: "power2.in" });
  window.dispatchEvent(new Event("page-leave"));
  await veil.cover();
  router.push(href);
  // Respaldo: si la página nueva no lo destapa (p. ej. un error), el velo se va solo
  window.clearTimeout(fallback);
  fallback = window.setTimeout(() => veil.reveal(), 4000);
}

/** Para enlaces: respeta Ctrl/Cmd/Mayús + clic (abrir en otra pestaña) y el clic central. */
export function shouldIntercept(e: React.MouseEvent) {
  return !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
}
