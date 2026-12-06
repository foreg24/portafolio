"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Button } from "@/components/Button";
import { hero, manifesto } from "@/content";
import { clamp, motionTokens } from "@/lib/motion";
import { useReady } from "@/lib/world";

/** Pausa entre letras del nombre, en segundos. */
const LETTER_STAGGER = 0.045;

/**
 * Capítulo "inicio". El 3D (la nube de partículas detrás del nombre) vive en el canvas global;
 * aquí solo va el texto. Las animaciones esperan a que termine la pantalla de carga.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const ready = useReady();

  // 0 con el inicio arriba del todo, 1 cuando ha salido por completo.
  // Funciones (no rangos): Framer acelera los rangos con ScrollTimeline y esa versión
  // calcula mal el progreso al principio de la página.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const fade = (from: number, to: number) => (p: number) => clamp(1 - (p - from) / (to - from), 0, 1);
  const nameScale = useTransform(scrollYProgress, (p) => 1 - 0.18 * p);
  const nameY = useTransform(scrollYProgress, (p) => `${p * 30}%`);
  // El texto se mantiene hasta que el manifiesto ya asoma por abajo: no hay pantalla vacía entre ambos.
  // El subtítulo y los botones se van antes de que la cámara atraviese el túnel de hielo
  const nameOpacity = useTransform(scrollYProgress, fade(0.3, 0.75));
  const contentOpacity = useTransform(scrollYProgress, fade(0.1, 0.4));
  const cueOpacity = useTransform(scrollYProgress, fade(0, 0.12));

  const words = hero.title.split(" ");
  const letterCount = hero.title.replace(/\s/g, "").length;
  const afterName = 0.1 + LETTER_STAGGER * letterCount + 0.3;

  const show = ready || !!reduceMotion;
  const fadeUp = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: motionTokens.distance },
          animate: show ? { opacity: 1, y: 0 } : { opacity: 0, y: motionTokens.distance },
          transition: { duration: motionTokens.duration, delay, ease: motionTokens.ease },
        };

  let letterIndex = 0;

  return (
    <section
      ref={ref}
      id="inicio"
      className="relative flex min-h-svh flex-col items-center px-6 text-center"
    >
      {/* Arriba: el nombre, centrado en el espacio libre; detrás, el cristal de partículas */}
      <div className="flex w-full flex-1 items-center justify-center pt-24">
        <motion.h1
          id="hero-name"
          className="text-mega"
          aria-label={hero.title}
          style={reduceMotion ? undefined : { scale: nameScale, y: nameY, opacity: nameOpacity }}
        >
          {words.map((word, w) => (
            <span key={w} aria-hidden="true" className="block whitespace-nowrap md:inline">
              {[...word].map((char) => {
                const i = letterIndex++;
                return (
                  <motion.span
                    key={i}
                    className="text-metal inline-block pb-[0.08em]"
                    {...(reduceMotion
                      ? {}
                      : {
                          initial: { opacity: 0, y: "0.35em", filter: "blur(12px)" },
                          animate: show
                            ? { opacity: 1, y: "0em", filter: "blur(0px)" }
                            : { opacity: 0, y: "0.35em", filter: "blur(12px)" },
                          transition: { duration: 0.9, delay: 0.1 + i * LETTER_STAGGER, ease: motionTokens.ease },
                        })}
                  >
                    {char}
                  </motion.span>
                );
              })}
              {w < words.length - 1 && <span className="hidden md:inline"> </span>}
            </span>
          ))}
        </motion.h1>
      </div>

      {/* Abajo: subtítulo, frase y botones. El cristal termina justo encima (ver layout.ts). */}
      <motion.div
        id="hero-details"
        data-text-block=""
        className="scrim flex flex-col items-center pb-28"
        style={reduceMotion ? undefined : { opacity: contentOpacity }}
      >
        {/* En móvil cada parte va en su línea y sin "·"; desde sm, en una sola línea con el separador. */}
        <motion.p className="text-title text-fg/90" {...fadeUp(afterName)}>
          {hero.subtitle.split(" · ").map((part, i) => (
            <span key={part}>
              {i > 0 && <span className="hidden sm:inline"> · </span>}
              <span className="block sm:inline">{part}</span>
            </span>
          ))}
        </motion.p>

        {/* Blanco al 70 %: el gris secundario no llega a 4.5:1 con el brillo del cristal justo encima */}
        <motion.p className="mt-5 max-w-2xl text-lead text-fg/70" {...fadeUp(afterName + motionTokens.stagger)}>
          {hero.lead}
        </motion.p>

        <motion.div
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
          {...fadeUp(afterName + motionTokens.stagger * 2)}
        >
          <Button href={hero.primaryCta.href}>{hero.primaryCta.label}</Button>
          <Button href={hero.secondaryCta.href} variant="secondary">
            {hero.secondaryCta.label}
          </Button>
        </motion.div>
      </motion.div>

      {/* Indicador de scroll. Dos capas: la exterior se desvanece con el scroll; la interior hace la entrada. */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        style={reduceMotion ? undefined : { opacity: cueOpacity }}
      >
        <motion.a
          href={`#${manifesto.id}`}
          className="flex flex-col items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-muted transition-colors duration-300 hover:text-fg"
          {...(reduceMotion
            ? {}
            : {
                initial: { opacity: 0 },
                animate: { opacity: show ? 1 : 0 },
                transition: { duration: motionTokens.duration, delay: afterName + 0.6, ease: motionTokens.ease },
              })}
        >
          <span>{hero.scrollLabel}</span>
          <span aria-hidden="true" className="relative h-10 w-px overflow-hidden bg-line">
            <span className="absolute left-1/2 top-0 size-1.5 -translate-x-1/2 animate-scroll-cue rounded-full bg-fg" />
          </span>
        </motion.a>
      </motion.div>
    </section>
  );
}
