"use client";

import type Lenis from "lenis";
import { useSyncExternalStore } from "react";
import { chapters } from "@/content";

/**
 * Estado compartido entre el HTML y la escena 3D. Es un objeto mutable (no estado de React)
 * para que la escena lo lea en cada frame sin provocar renders.
 */
export const world = {
  /** Progreso del scroll de toda la página, 0 → 1 (lo escribe ScrollTrigger). */
  progress: 0,
  /** Transición de entrada desde el capítulo "carga" hasta "inicio", 0 → 1 (la anima el Loader). */
  intro: 0,
  /**
   * Progreso de scroll en el que la cámara llega a cada capítulo con sección (inicio … contacto).
   * Se recalcula con la posición real de cada sección en cada refresh de ScrollTrigger.
   */
  stops: chapters.slice(1).map((_, i, a) => i / (a.length - 1)),
  /** Posición actual de la cámara en la curva, en "capítulos" (0 = carga, 1 = inicio, …). */
  u: 0,
  /** Frames renderizados por la escena (diagnóstico: permite comprobar que se pausa). */
  frames: 0,
  lenis: null as Lenis | null,
  /** false si el navegador no tiene WebGL (se sugiere la versión simple). */
  webgl: true,
  /**
   * Etiquetas HUD de los proyectos, en píxeles de pantalla (las calcula la escena en cada frame).
   * hud[proyecto][etiqueta] = punto de anclaje en la figura (ax, ay), posición de la etiqueta (lx, ly),
   * lado (1 = hacia la derecha) y visibilidad (0-1).
   */
  hud: [] as { ax: number; ay: number; lx: number; ly: number; side: number; w: number }[][],
};

/** Convierte el progreso del scroll en posición sobre la curva (1 = inicio … último capítulo). */
export function chapterParam(progress: number): number {
  const s = world.stops;
  if (progress <= s[0]) return 1;
  for (let i = 0; i < s.length - 1; i++) {
    if (progress <= s[i + 1]) {
      const span = s[i + 1] - s[i];
      return 1 + i + (span > 1e-6 ? (progress - s[i]) / span : 1);
    }
  }
  return s.length; // último capítulo
}

/* ── Primer frame de la escena: el Loader espera a que exista ── */
let resolveFirstFrame: () => void = () => {};
export const firstFrame = new Promise<void>((resolve) => {
  resolveFirstFrame = resolve;
});
export const markFirstFrame = () => resolveFirstFrame();

/* ── "Listo": la carga terminó y el inicio puede animarse ── */
let ready = false;
const listeners = new Set<() => void>();
export function setReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}
export function useReady() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => ready,
    () => false,
  );
}
