"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { clamp, motionTokens } from "@/lib/motion";

type RevealProps = {
  children: ReactNode;
  /** Retraso en segundos, útil para escalonar elementos. */
  delay?: number;
  /** Distancia de subida en px (se limita a 12–24). */
  y?: number;
  /** Duración en segundos (se limita a 0.6–0.9). */
  duration?: number;
  className?: string;
};

/** Aparece con fade + subida la primera vez que entra en pantalla. */
export function Reveal({
  children,
  delay = 0,
  y = motionTokens.distance,
  duration = motionTokens.duration,
  className,
}: RevealProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: clamp(y, 12, 24) }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: clamp(duration, 0.6, 0.9), delay, ease: motionTokens.ease }}
    >
      {children}
    </motion.div>
  );
}
