"use client";

import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { chapters } from "@/content";
import { clamp } from "@/lib/motion";
import { world } from "@/lib/world";

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll suave con Lenis, movido por el ticker de GSAP y conectado a ScrollTrigger.
 * También crea la línea de tiempo maestra: el progreso del scroll (0 → 1) que mueve la cámara.
 * Con "reducir movimiento" no hay suavizado, pero la línea de tiempo sigue funcionando.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();

  // Lenis + GSAP
  useEffect(() => {
    if (reduceMotion) return;
    const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.1, smoothWheel: true });
    world.lenis = lenis;
    if (document.documentElement.dataset.loading !== undefined) lenis.stop();

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      world.lenis = null;
    };
  }, [reduceMotion]);

  // Línea de tiempo maestra
  useEffect(() => {
    const master = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        world.progress = self.progress;
      },
    });

    // La cámara llega a cada capítulo cuando su sección toca el borde superior de la pantalla.
    const computeStops = () => {
      const max = ScrollTrigger.maxScroll(window);
      world.stops = chapters.slice(1).map((c, i, all) => {
        const el = c.sectionId ? document.getElementById(c.sectionId) : null;
        if (!el || max <= 0) return i / (all.length - 1);
        return clamp((el.getBoundingClientRect().top + window.scrollY) / max, 0, 1);
      });
      // Pausas: hasta que el final de la sección llega al borde inferior de la pantalla
      world.holds = chapters.slice(1).map((c, i) => {
        const el = c.hold && c.sectionId ? document.getElementById(c.sectionId) : null;
        if (!el || max <= 0) return world.stops[i];
        const end = el.getBoundingClientRect().top + window.scrollY + el.offsetHeight - window.innerHeight;
        return Math.max(world.stops[i], clamp(end / max, 0, 1));
      });
    };
    ScrollTrigger.addEventListener("refresh", computeStops);
    ScrollTrigger.refresh();
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      master.kill();
      ScrollTrigger.removeEventListener("refresh", computeStops);
    };
  }, []);

  return <>{children}</>;
}
