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
  /**
   * Fin de la pausa de cada capítulo (progreso). Igual a su parada salvo en los capítulos con `hold`:
   * ahí la cámara se queda quieta hasta que se termina de recorrer la sección.
   */
  holds: chapters.slice(1).map((_, i, a) => i / (a.length - 1)),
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
  /**
   * Habilidades: núcleo de la esfera orbital en pantalla (px) y visibilidad del capítulo (0-1),
   * y el área elegida en el HTML (-1: ninguna). Las líneas del HTML salen del núcleo.
   */
  skills: { cx: 0, cy: 0, w: 0 },
  /** Habilidades: inicio de la sección y recorrido de la pausa (px), para que la esfera suba con el HTML. */
  skillsScroll: { top: 0, hold: 0, worldPerPx: 0 },
  skillFocus: -1,
  /** Salida hacia otra página: 0 → 1 dispersa y apaga las partículas (ver lib/transition). */
  exit: 0,
  /**
   * Perfil de rendimiento bajo (equipo lento, detectado al cargar): menos partículas, sin bloom ni
   * bancos de niebla, hielo simple, DPR 1 y etiquetas HUD sin líneas.
   */
  lowPower: false,
  /** true: la cámara salta a su sitio en el siguiente frame (al volver de un caso de estudio). */
  snap: false,
};

/** Convierte el progreso del scroll en posición sobre la curva (1 = inicio … último capítulo). */
export function chapterParam(progress: number): number {
  const s = world.stops;
  const h = world.holds;
  if (progress <= s[0]) return 1;
  for (let i = 0; i < s.length - 1; i++) {
    if (progress <= s[i + 1]) {
      // Pausa: la cámara se queda en el capítulo mientras se recorre su sección
      const from = Math.min(Math.max(h[i] ?? s[i], s[i]), s[i + 1]);
      if (progress <= from) return 1 + i;
      const span = s[i + 1] - from;
      return 1 + i + (span > 1e-6 ? (progress - from) / span : 1);
    }
  }
  return s.length; // último capítulo
}

/* ── Primer frame de la escena: el Loader espera a que exista ──
 * Se reinicia cada vez que el mundo se monta de nuevo (al volver de un caso de estudio). */
let resolveFirstFrame: () => void = () => {};
let firstFramePromise = new Promise<void>((resolve) => {
  resolveFirstFrame = resolve;
});
export const firstFrame = () => firstFramePromise;
export const markFirstFrame = () => resolveFirstFrame();
export function resetFirstFrame() {
  firstFramePromise = new Promise<void>((resolve) => {
    resolveFirstFrame = resolve;
  });
}

/* ── "Listo": la carga terminó y el inicio puede animarse ── */
let ready = false;
const listeners = new Set<() => void>();
export function setReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}
/** Al montar el mundo otra vez (volviendo de otra página), la carga empieza de nuevo. */
export function resetReady() {
  if (!ready) return;
  ready = false;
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
