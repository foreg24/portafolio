"use client";

import { useEffect, useRef, type ElementType } from "react";
import { diag } from "@/lib/diag";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/\\";
const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Anima `el` de caracteres aleatorios al texto final ("descifrado"). Cada carácter se fija en un
 * momento distinto; espacios y signos se mantienen. Dura `duration` ms (< 600). Devuelve un cancelador.
 */
export function scrambleTo(el: HTMLElement, text: string, duration = 520): () => void {
  if (reduceMotion() || diag("noscramble")) {
    el.textContent = text;
    return () => {};
  }
  const chars = [...text];
  const settle = chars.map((_, i) => ((i / Math.max(1, chars.length - 1)) * 0.65 + Math.random() * 0.35) * duration);
  const start = performance.now();
  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    const t = now - start;
    if (now - last > 28 || t >= duration) {
      last = now;
      el.textContent = chars
        .map((c, i) => (t >= settle[i] || /\s|[·.,:;—–\-()/]/.test(c) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
        .join("");
    }
    if (t < duration) raf = requestAnimationFrame(tick);
    else el.textContent = text;
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    el.textContent = text;
  };
}

/**
 * Texto que se "descifra" la primera vez que entra en pantalla.
 * El texto final ocupa su sitio (invisible) y el descifrado se dibuja encima: no hay saltos de diseño.
 * Los lectores de pantalla leen siempre el texto final (en un span sr-only: aria-label no está
 * permitido en párrafos).
 */
export function Scramble({
  text,
  as: Tag = "span",
  className,
  duration = 520,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  duration?: number;
}) {
  const root = useRef<HTMLElement>(null);
  const overlay = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current;
    const ov = overlay.current;
    if (!el || !ov) return;
    let cancel = () => {};
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        cancel = scrambleTo(ov, text, duration);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancel();
    };
  }, [text, duration]);

  return (
    <Tag ref={root} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="relative inline-block">
        <span className="invisible">{text}</span>
        <span ref={overlay} className="absolute inset-0">
          {text}
        </span>
      </span>
    </Tag>
  );
}
