"use client";

import gsap from "gsap";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { chapters, projects } from "@/content";
import { useReady, world } from "@/lib/world";
import { diag } from "@/lib/diag";
import { scrambleTo } from "./Scramble";
import { ambient } from "./sound";

const SECTIONS = chapters.length - 1; // sin contar "carga"
const pad = (n: number) => String(n).padStart(2, "0");
const chapterText = (i: number) => `${pad(i)} / ${pad(SECTIONS)} — ${chapters[i].label.toUpperCase()}`;

/**
 * HUD minimalista y técnico, en monoespaciada pequeña y gris:
 * - marcas de encuadre en las esquinas, capítulo actual y barra de progreso del scroll
 * - botones de "versión simple" y de sonido (apagado por defecto)
 * - etiquetas flotantes junto a cada figura de proyecto, unidas a ella con líneas finas
 * En móvil solo queda el capítulo actual.
 */
export function Hud() {
  const ready = useReady();
  const chapterRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const labelRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    if (diag("nohud")) return;
    let current = -1;
    let cancel = () => {};
    const shown = projects.map((p) => (p.hud ?? []).map(() => false));
    const cancels: (() => void)[] = [];

    /*
     * Rendimiento: en cada frame solo se escriben transform y opacity, y solo si cambiaron.
     * Nada de leer medidas del DOM por frame (forzaría un layout): el tamaño de las etiquetas se mide
     * al montar y al cambiar el tamaño de la ventana. Las líneas son <div> de 1 px que se estiran y
     * giran con transform (mover una línea SVG cambiando sus atributos recalcula su geometría).
     */
    const desktop = window.matchMedia("(min-width: 768px)");
    const sizes = projects.map((p) => (p.hud ?? []).map(() => ({ w: 0, h: 0 })));
    const measure = () =>
      labelRefs.current.forEach((row, p) =>
        row.forEach((el, j) => {
          if (el) sizes[p][j] = { w: el.offsetWidth, h: el.offsetHeight };
        }),
      );
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    // Última escritura de cada elemento (en memoria, no en atributos: cambiar un atributo también
    // recalcula estilos). Si el valor no cambió, no se toca el DOM.
    const lastT = new WeakMap<HTMLElement, string>();
    const lastO = new WeakMap<HTMLElement, string>();
    const write = (el: HTMLElement, prop: "transform" | "opacity", value: string) => {
      const memo = prop === "transform" ? lastT : lastO;
      if (memo.get(el) === value) return;
      memo.set(el, value);
      el.style[prop] = value;
    };
    let lastPct = -1;
    let lastBar = "";

    const tick = () => {
      // Capítulo actual (se descifra al cambiar) y nota del ambiente sonoro
      const i = Math.min(Math.max(Math.round(world.u), 1), SECTIONS);
      if (i !== current && chapterRef.current) {
        current = i;
        cancel();
        cancel = scrambleTo(chapterRef.current, chapterText(i), 420);
        ambient.setChapter(i);
      }
      // Lo demás solo existe en escritorio (en móvil está oculto: no se escribe nada)
      if (!desktop.matches) return;

      // Progreso del scroll: la barra con transform; el número solo cuando cambia
      const bar = `scaleX(${world.progress.toFixed(3)})`;
      if (bar !== lastBar && barRef.current) {
        lastBar = bar;
        barRef.current.style.transform = bar;
      }
      const pct = Math.round(world.progress * 100);
      if (pct !== lastPct && pctRef.current) {
        lastPct = pct;
        pctRef.current.textContent = `${String(pct).padStart(3, " ")}%`;
      }

      // Etiquetas de proyecto: posición, línea y aparición. En el perfil bajo, sin líneas.
      const lines = !world.lowPower;
      world.hud.forEach((labels, p) => {
        labels.forEach((l, j) => {
          const el = labelRefs.current[p]?.[j];
          const line = lineRefs.current[p]?.[j];
          if (!el || !line) return;
          const op = l.w > 0.02 ? l.w.toFixed(2) : "0";
          write(el, "opacity", op);
          write(line, "opacity", lines && l.w > 0.02 ? (l.w * 0.7).toFixed(2) : "0");
          if (op === "0") {
            shown[p][j] = false;
            return;
          }
          // La etiqueta crece hacia fuera de la figura y nunca sale de la pantalla
          const { w, h } = sizes[p][j];
          let x = l.side > 0 ? l.lx : l.lx - w;
          x = Math.min(Math.max(x, 16), innerWidth - w - 16);
          const y = Math.min(Math.max(l.ly - h / 2, 90), innerHeight - h - 60);
          write(el, "transform", `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
          if (lines) {
            // La línea va del anclaje en la figura al borde interior de la etiqueta
            const ex = l.side > 0 ? x : x + w;
            const ey = y + h / 2;
            const dx = ex - l.ax;
            const dy = ey - l.ay;
            const len = Math.hypot(dx, dy);
            const ang = Math.atan2(dy, dx);
            write(line, "transform", `translate(${l.ax.toFixed(1)}px, ${l.ay.toFixed(1)}px) rotate(${ang.toFixed(4)}rad) scaleX(${len.toFixed(1)})`);
          }
          if (l.w > 0.6 && !shown[p][j]) {
            shown[p][j] = true;
            const text = el.querySelector<HTMLElement>("[data-text]");
            if (text) cancels.push(scrambleTo(text, projects[p].hud![j], 480));
          }
        });
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", measure);
      cancel();
      cancels.forEach((c) => c());
    };
  }, []);

  const toggleSound = async () => setSoundOn(await ambient.toggle());

  const mono = "font-mono text-[11px] uppercase tracking-[0.14em] text-fg/60";
  const corner = "absolute size-5 border-fg/25";

  return (
    <div
      aria-hidden={!ready}
      className="pointer-events-none fixed inset-0 z-40 transition-opacity duration-700"
      style={{ opacity: ready ? 1 : 0 }}
    >
      {/* Marcas de encuadre */}
      <div className="hidden md:block">
        <span className={`${corner} left-4 top-4 border-l border-t`} />
        <span className={`${corner} right-4 top-4 border-r border-t`} />
        <span className={`${corner} bottom-4 left-4 border-b border-l`} />
        <span className={`${corner} bottom-4 right-4 border-b border-r`} />
      </div>

      {/* Capítulo actual (también en móvil) */}
      <div className={`absolute bottom-5 left-5 md:bottom-7 md:left-9 ${mono}`} aria-live="polite">
        <span ref={chapterRef}>{chapterText(1)}</span>
      </div>

      {/* Progreso + versión simple + sonido (solo escritorio) */}
      <div className={`absolute bottom-7 right-9 hidden items-center gap-5 md:flex ${mono}`}>
        <Link href="/cv" className="pointer-events-auto transition-colors hover:text-fg">
          Ver versión simple
        </Link>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? "Apagar el sonido ambiente" : "Encender el sonido ambiente"}
          className="pointer-events-auto flex items-center gap-2 transition-colors hover:text-fg"
        >
          <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2">
            <path d="M1 4h3l3-3v10L4 8H1z" />
            {soundOn ? <path d="M9.5 3.5a3.5 3.5 0 0 1 0 5M11 1.5a6 6 0 0 1 0 9" /> : <path d="M9 4l4 4M13 4l-4 4" />}
          </svg>
          {soundOn ? "Sonido" : "Silencio"}
        </button>
        <span className="flex items-center gap-3">
          <span className="relative h-px w-28 overflow-hidden bg-fg/20">
            <span ref={barRef} className="absolute inset-0 origin-left bg-fg/70 will-change-transform" style={{ transform: "scaleX(0)" }} />
          </span>
          <span ref={pctRef} className="w-10 whitespace-pre text-right tabular-nums [contain:strict] h-[1.2em]">
            {"  0%"}
          </span>
        </span>
      </div>

      {/* Etiquetas de los proyectos, unidas a su figura con líneas finas (solo escritorio).
          Cada línea es un <div> de 1 × 1 px que se estira (scaleX) y gira con transform. */}
      <div className="hidden md:block">
        {projects.map((p, i) =>
          (p.hud ?? []).slice(0, 3).map((_, j) => (
            <div
              key={`${i}-${j}`}
              ref={(el) => {
                (lineRefs.current[i] ??= [])[j] = el;
              }}
              className="absolute left-0 top-0 h-px w-px origin-[0_50%] bg-fg/50 will-change-transform"
              style={{ opacity: 0 }}
            />
          )),
        )}
      </div>
      <div className="hidden md:block">
        {projects.map((p, i) =>
          (p.hud ?? []).slice(0, 3).map((text, j) => (
            <div
              key={`${i}-${j}`}
              ref={(el) => {
                (labelRefs.current[i] ??= [])[j] = el;
              }}
              className="absolute left-0 top-0 flex items-center gap-2 will-change-transform rounded-[4px] border border-fg/20 bg-black/55 px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg/85"
              style={{ opacity: 0 }}
            >
              <span className="size-1 rounded-full bg-accent" />
              <span data-text="">{text}</span>
            </div>
          )),
        )}
      </div>
    </div>
  );
}
