/**
 * Tokens de movimiento. Única regla: fade + subida corta, una sola vez, al entrar en pantalla.
 */
export const motionTokens = {
  /** Duración por defecto en segundos (rango permitido: 0.6–0.9). */
  duration: 0.8,
  /** Distancia de subida por defecto en px (rango permitido: 12–24). */
  distance: 20,
  /** Curva ease-out suave. */
  ease: [0.22, 1, 0.36, 1] as const,
  /** Escalonado entre elementos hermanos, en segundos. */
  stagger: 0.08,
} as const;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);
