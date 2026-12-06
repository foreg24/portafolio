"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useRef } from "react";
import { manifesto } from "@/content";

/**
 * Frase que se ilumina palabra por palabra (de gris a blanco) mientras haces scroll.
 * La sección es alta y el texto se queda fijo (sticky) mientras dura el efecto.
 */
export function Manifesto() {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const words = manifesto.text.split(" ");

  if (reduceMotion) {
    return (
      <section id={manifesto.id} className="px-6 py-40">
        <p data-text-block="" className="scrim mx-auto max-w-5xl text-display">{manifesto.text}</p>
      </section>
    );
  }

  return (
    <section ref={ref} id={manifesto.id} className="relative h-[200svh] px-6">
      <div data-sticky="" className="sticky top-0 flex h-svh items-center">
        <p data-text-block="" className="scrim mx-auto max-w-5xl select-none text-display">
          <span className="sr-only">{manifesto.text}</span>
          <span aria-hidden="true">
          {words.map((word, i) => {
            // El efecto va del 10% al 85% del recorrido: hay un momento quieto al entrar y al salir.
            const start = 0.1 + (i / words.length) * 0.75;
            const end = start + 0.75 / words.length;
            return (
              <Word key={i} progress={scrollYProgress} range={[start, end]}>
                {word}
              </Word>
            );
          })}
          </span>
        </p>
      </div>
    </section>
  );
}

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <>
      <motion.span aria-hidden="true" style={{ opacity }}>
        {children}
      </motion.span>{" "}
    </>
  );
}
