"use client";

import gsap from "gsap";
import { useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { loader } from "@/content";
import { firstFrame, setReady, world } from "@/lib/world";

/**
 * Pantalla de carga: contador 0 → 100 % en monoespaciada y una línea fina que se llena.
 * Llega al 90 % en `loader.minDuration`; el último 10 % espera a las fuentes y al primer
 * frame de la escena. Después abre con la cámara volando del capítulo "carga" al "inicio".
 */
export function Loader() {
  const reduceMotion = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const counter = { v: 0 };
    const render = () => {
      if (count.current) count.current.textContent = String(Math.round(counter.v));
      if (line.current) line.current.style.transform = `scaleX(${counter.v / 100})`;
    };

    const fast = !!reduceMotion;
    const timeout = new Promise<void>((r) => setTimeout(r, 6000)); // por si WebGL no arranca
    const assets = Promise.race([Promise.all([document.fonts?.ready, firstFrame]), timeout]);

    const first = gsap.to(counter, { v: 90, duration: fast ? 0.3 : loader.minDuration, ease: "power2.inOut", onUpdate: render });
    let cancelled = false;

    Promise.all([assets, first.then()]).then(() => {
      if (cancelled) return;
      gsap.to(counter, {
        v: 100,
        duration: 0.35,
        ease: "power1.out",
        onUpdate: render,
        onComplete: open,
      });
    });

    function open() {
      // 1) El contador se va primero: nunca coincide en pantalla con el cristal
      const gone = fast ? 0 : 0.4;
      gsap.to(panel.current, { opacity: 0, y: -10, duration: gone, ease: "power2.in" });
      // 2) Después la cámara vuela de "carga" a "inicio" y el velo negro se abre
      gsap.to(world, { intro: 1, duration: fast ? 0 : 2.6, delay: gone, ease: "power3.inOut" });
      // 3) El inicio (y la barra) empiezan a aparecer mientras la cámara llega
      gsap.delayedCall(fast ? 0 : gone + 0.9, setReady);
      gsap.to(root.current, {
        opacity: 0,
        duration: fast ? 0.2 : 0.9,
        delay: gone,
        ease: "power2.out",
        onComplete: () => {
          delete document.documentElement.dataset.loading;
          world.lenis?.start();
          setDone(true);
        },
      });
    }

    return () => {
      cancelled = true;
      first.kill();
    };
  }, [reduceMotion]);

  if (done) return null;

  return (
    <div
      ref={root}
      data-loader=""
      role="status"
      aria-live="polite"
      aria-label={loader.label}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-bg"
    >
      <div ref={panel} className="w-[min(280px,70vw)]">
        <div className="flex items-end justify-between font-mono text-muted">
          <span className="text-[11px] uppercase tracking-[0.2em]">{loader.label}</span>
          <span className="tabular-nums text-fg">
            <span ref={count} className="text-5xl font-light tracking-[-0.04em]">
              0
            </span>
            <span className="ml-1 text-sm text-muted">%</span>
          </span>
        </div>
        <div className="mt-4 h-px overflow-hidden bg-line">
          <div ref={line} className="h-full origin-left bg-fg" style={{ transform: "scaleX(0)" }} />
        </div>
      </div>
      {/* Para quien prefiera saltarse la experiencia */}
      <Link
        href="/cv"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 font-mono text-[11px] uppercase tracking-[0.18em] text-fg/60 underline-offset-4 transition-colors hover:text-fg hover:underline"
      >
        Ver versión simple
      </Link>
    </div>
  );
}
