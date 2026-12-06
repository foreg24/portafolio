"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CountUp } from "@/components/CountUp";
import { Glass } from "@/components/Glass";
import { Reveal } from "@/components/Reveal";
import { Section } from "@/components/Section";
import { stats, statsSection } from "@/content";
import { motionTokens } from "@/lib/motion";
import { FINE_POINTER, useMediaQuery } from "@/lib/useMediaQuery";

/** Cada cifra en una tarjeta de vidrio. Aparecen con escala 0.96 → 1 y un desenfoque que se aclara. */
export function Stats() {
  const reduceMotion = useReducedMotion();
  // El desenfoque que se aclara es caro en móvil: allí solo escala + fade.
  const finePointer = useMediaQuery(FINE_POINTER);
  const blur = finePointer ? 14 : 0;

  return (
    <Section id={statsSection.id} width="wide" chapter className="relative isolate overflow-hidden">
      {/* Halo azul detrás de las tarjetas: le da al vidrio algo que desenfocar y refractar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[58%] -z-10 h-[520px] w-[min(1300px,150vw)] -translate-x-1/2 -translate-y-1/2 opacity-30"
        style={{
          background:
            "radial-gradient(ellipse closest-side, var(--accent) 0%, color-mix(in oklab, var(--accent) 35%, transparent) 35%, transparent 100%)",
        }}
      />
      <Reveal>
        <h2 data-text-block="" className="scrim mx-auto w-fit text-center text-sm font-medium text-fg/70">
          {statsSection.title}
        </h2>
      </Reveal>

      {/* Huecos amplios: cada tarjeta tiene su propio monolito de hielo detrás, separado de los demás */}
      <ul data-stats="" className="mt-12 grid grid-cols-1 gap-8 sm:mt-16 md:grid-cols-3 md:gap-12">
        {stats.map((stat, i) => (
          <motion.li
            key={stat.label}
            {...(reduceMotion
              ? {}
              : {
                  initial: { opacity: 0, scale: 0.96 },
                  // Keyframes: el valor de blur se lee al entrar en pantalla (ya se sabe si es escritorio).
                  whileInView: { opacity: 1, scale: 1, filter: [`blur(${blur}px)`, "blur(0px)"] },
                  viewport: { once: true, amount: 0.4 },
                  transition: { duration: 0.9, delay: i * motionTokens.stagger * 1.5, ease: motionTokens.ease },
                })}
          >
            {/* Vidrio más opaco que el resto: los anillos pasan por detrás de las cifras */}
            <Glass spotlight className="h-full rounded-card [--glass-fill:rgb(22_22_24/0.72)] light:[--glass-fill:rgb(255_255_255/0.8)]">
              <div data-text-block="" className="flex h-full flex-col items-center px-8 py-12 text-center sm:py-14">
                <p className="sr-only">
                  {stat.value}
                  {stat.suffix} {stat.label}
                </p>
                <p aria-hidden="true" className="text-stat">
                  <CountUp value={stat.value} delay={0.2 + i * 0.12} />
                  {stat.suffix && <span className="text-accent">{stat.suffix}</span>}
                </p>
                {/* Sobre vidrio el gris secundario (#86868B) no llega a 4.5:1: se usa blanco al 70 % */}
                <p aria-hidden="true" className="mt-4 max-w-[16rem] text-[17px] leading-snug text-fg/70">
                  {stat.label}
                </p>
              </div>
            </Glass>
          </motion.li>
        ))}
      </ul>
    </Section>
  );
}
