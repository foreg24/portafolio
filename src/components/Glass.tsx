"use client";

import { useRef, type ElementType, type HTMLAttributes, type PointerEvent, type ReactNode } from "react";

type GlassProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  children: ReactNode;
  /** Brillo radial que sigue al cursor (para tarjetas). */
  spotlight?: boolean;
};

/**
 * Liquid glass: fondo translúcido con desenfoque, borde de luz, sombra interior
 * y un reflejo especular que sigue levemente al cursor. En Chromium además refracta
 * el fondo (ver GlassFilter). Los estilos viven en globals.css (.glass).
 */
export function Glass({ as: Tag = "div", children, spotlight = false, className = "", onPointerMove, ...rest }: GlassProps) {
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);

  const handleMove = (e: PointerEvent<HTMLElement>) => {
    onPointerMove?.(e);
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const x = (clientX - r.left) / r.width;
      const y = (clientY - r.top) / r.height;
      // Reflejo: se desplaza poco desde su posición de reposo (arriba a la izquierda).
      el.style.setProperty("--gx", `${22 + (x - 0.5) * 30}%`);
      el.style.setProperty("--gy", `${-10 + (y - 0.5) * 20}%`);
      if (spotlight) {
        el.style.setProperty("--sx", `${clientX - r.left}px`);
        el.style.setProperty("--sy", `${clientY - r.top}px`);
      }
    });
  };

  return (
    <Tag ref={ref} className={`glass ${className}`} onPointerMove={handleMove} {...rest}>
      <span aria-hidden="true" className="glass-specular" />
      {spotlight && <span aria-hidden="true" className="glass-spotlight" />}
      <div className="relative z-[3] h-full">{children}</div>
    </Tag>
  );
}
