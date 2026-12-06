"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

type CountUpProps = {
  value: number;
  /** Duración del conteo en segundos. */
  duration?: number;
  delay?: number;
};

const format = new Intl.NumberFormat("es-CO");

/**
 * Cuenta de 0 a `value` la primera vez que entra en pantalla.
 * Escribe el número directamente en el DOM (sin re-render de React en cada frame).
 */
export function CountUp({ value, duration = 1.4, delay = 0 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || reduceMotion) return;
    const controls = animate(0, value, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        el.textContent = format.format(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [inView, reduceMotion, value, duration, delay]);

  return (
    <span ref={ref} className="tabular-nums">
      {format.format(reduceMotion ? value : 0)}
    </span>
  );
}
