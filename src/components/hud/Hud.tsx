"use client";

import gsap from "gsap";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { chapters, projects } from "@/content";
import { useReady, world } from "@/lib/world";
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
  const svgRef = useRef<SVGSVGElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    let current = -1;
    let cancel = () => {};
    const shown = projects.map((p) => (p.hud ?? []).map(() => false));
    const cancels: (() => void)[] = [];

    const tick = () => {
      // Capítulo actual (se descifra al cambiar) y nota del ambiente sonoro
      const i = Math.min(Math.max(Math.round(world.u), 1), SECTIONS);
      if (i !== current && chapterRef.current) {
        current = i;
        cancel();
        cancel = scrambleTo(chapterRef.current, chapterText(i), 420);
        ambient.setChapter(i);
      }
      // Progreso del scroll
      const pct = world.progress;
      if (barRef.current) barRef.current.style.transform = `scaleX(${pct})`;
      if (pctRef.current) pctRef.current.textContent = `${String(Math.round(pct * 100)).padStart(3, " ")}%`;

      // Etiquetas de proyecto: posición, línea y aparición
      const svg = svgRef.current;
      world.hud.forEach((labels, p) => {
        labels.forEach((l, j) => {
          const el = labelRefs.current[p]?.[j];
          const line = svg?.querySelector<SVGLineElement>(`[data-line="${p}-${j}"]`);
          if (!el || !line) return;
          const visible = l.w > 0.02;
          el.style.opacity = String(l.w);
          line.style.opacity = String(l.w * 0.7);
          if (!visible) {
            shown[p][j] = false;
            return;
          }
          // La etiqueta crece hacia fuera de la figura y nunca sale de la pantalla
          const w = el.offsetWidth, h = el.offsetHeight;
          let x = l.side > 0 ? l.lx : l.lx - w;
          x = Math.min(Math.max(x, 16), innerWidth - w - 16);
          const y = Math.min(Math.max(l.ly - h / 2, 90), innerHeight - h - 60);
          el.style.transform = `translate(${x}px, ${y}px)`;
          const ex = l.side > 0 ? x : x + w; // la línea llega al borde interior de la etiqueta
          line.setAttribute("x1", String(l.ax));
          line.setAttribute("y1", String(l.ay));
          line.setAttribute("x2", String(ex));
          line.setAttribute("y2", String(y + h / 2));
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
            <span ref={barRef} className="absolute inset-0 origin-left bg-fg/70" style={{ transform: "scaleX(0)" }} />
          </span>
          <span ref={pctRef} className="w-10 whitespace-pre text-right tabular-nums">
            {"  0%"}
          </span>
        </span>
      </div>

      {/* Etiquetas de los proyectos, unidas a su figura con líneas finas (solo escritorio) */}
      <svg ref={svgRef} className="absolute inset-0 hidden h-full w-full md:block">
        {projects.map((p, i) =>
          (p.hud ?? []).slice(0, 3).map((_, j) => (
            <line key={`${i}-${j}`} data-line={`${i}-${j}`} stroke="currentColor" strokeWidth="1" className="text-fg/50" style={{ opacity: 0 }} />
          )),
        )}
      </svg>
      <div className="hidden md:block">
        {projects.map((p, i) =>
          (p.hud ?? []).slice(0, 3).map((text, j) => (
            <div
              key={`${i}-${j}`}
              ref={(el) => {
                (labelRefs.current[i] ??= [])[j] = el;
              }}
              className="absolute left-0 top-0 flex items-center gap-2 rounded-[4px] border border-fg/20 bg-black/55 px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg/85"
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
