"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import {
  siDocker,
  siFastapi,
  siFirebase,
  siGit,
  siJavascript,
  siKotlin,
  siNextdotjs,
  siNodedotjs,
  siPython,
  siReact,
  siTailwindcss,
  siTypescript,
  type SimpleIcon,
} from "simple-icons";
import { Glass } from "@/components/Glass";
import { Reveal } from "@/components/Reveal";
import { Scramble } from "@/components/hud/Scramble";
import { caseFor, projects, skills, skillsSection, stackLogos } from "@/content";
import { orbitLayout, type OrbitLabel } from "@/lib/skillsOrbit";
import { diag } from "@/lib/diag";
import { world } from "@/lib/world";

// Solo los iconos que se usan (importarlos todos sumaría megas al paquete)
const ICONS: Record<string, SimpleIcon> = {
  siTypescript,
  siJavascript,
  siPython,
  siKotlin,
  siReact,
  siNextdotjs,
  siNodedotjs,
  siTailwindcss,
  siFastapi,
  siFirebase,
  siDocker,
  siGit,
};

const projectName = (slug: string) => projects.find((p) => p.slug === slug)?.name ?? slug;

type Layout = ReturnType<typeof orbitLayout> & { width: number; height: number };

/**
 * Capítulo "Habilidades": la esfera orbital (partículas, en la escena 3D) con las 5 áreas flotando
 * alrededor, unidas al núcleo con líneas finas. Al pasar el cursor (o tocar) un área se ilumina su
 * anillo y aparece una placa de vidrio con sus herramientas y los proyectos donde la apliqué.
 * Debajo, la fila de logos del stack: monocromos, con su color de marca al pasar el cursor.
 */
export function Skills() {
  const orbitRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const plaqueRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [active, setActive] = useState(-1);
  const leaveTimer = useRef(0);

  // Geometría de la órbita: se recalcula al cambiar el tamaño del área
  useLayoutEffect(() => {
    const el = orbitRef.current;
    if (!el) return;
    const measure = () => setLayout({ ...orbitLayout(el.offsetWidth, el.offsetHeight), width: el.offsetWidth, height: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // El área elegida ilumina su anillo en la escena
  useEffect(() => {
    world.skillFocus = active;
  }, [active]);
  useEffect(() => () => void (world.skillFocus = -1), []);

  // Líneas del núcleo a cada etiqueta: el núcleo lo proyecta la escena en cada frame (world.skills)
  useEffect(() => {
    if (!layout || diag("noskills")) return;
    const orbit = orbitRef.current;
    if (!orbit) return;
    const lines = lineRefs.current;
    // Posición del área en el documento: se mide una vez (y al cambiar el layout); en cada frame
    // solo se resta el scroll, sin leer el layout (eso forzaría un reflow por frame)
    let docLeft = 0;
    let docTop = 0;
    const measure = () => {
      const r = orbit.getBoundingClientRect();
      docLeft = r.left + window.scrollX;
      docTop = r.top + window.scrollY;
    };
    measure();
    ScrollTrigger.addEventListener("refresh", measure);
    // Solo se escribe transform y opacity, y solo si cambiaron (las líneas son <div> girados)
    const memo = { transform: new WeakMap<HTMLElement, string>(), opacity: new WeakMap<HTMLElement, string>() };
    const set = (el: HTMLElement, prop: "transform" | "opacity", v: string) => {
      if (memo[prop].get(el) === v) return;
      memo[prop].set(el, v);
      el.style[prop] = v;
    };
    const tick = () => {
      // Sin WebGL no hay núcleo proyectado: las líneas salen del centro del área
      const w = world.webgl ? world.skills.w : 1;
      if (w <= 0) {
        lines.forEach((l) => l && set(l, "opacity", "0"));
        return;
      }
      const left = docLeft - window.scrollX;
      const top = docTop - window.scrollY;
      const nx = world.webgl ? world.skills.cx - left : layout.cx;
      const ny = world.webgl ? world.skills.cy - top : layout.cy;
      lines.forEach((line, i) => {
        if (!line) return;
        const l = layout.labels[i];
        // La línea nace en el borde del núcleo, no en su centro
        const dx = l.x - nx;
        const dy = l.y - ny;
        const len = Math.hypot(dx, dy) || 1;
        const start = Math.min(layout.R * 0.28, len * 0.4);
        const x1 = nx + (dx / len) * start;
        const y1 = ny + (dy / len) * start;
        set(line, "transform", `translate(${x1.toFixed(1)}px, ${y1.toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad) scaleX(${(len - start).toFixed(1)})`);
        set(line, "opacity", (w * (active === -1 ? 0.55 : active === i ? 1 : 0.25)).toFixed(2));
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener("refresh", measure);
    };
  }, [layout, active]);

  // Tocar fuera (o Escape) cierra la placa
  useEffect(() => {
    if (active === -1) return;
    const onDown = (e: PointerEvent) => {
      if (!orbitRef.current?.parentElement?.contains(e.target as Node)) setActive(-1);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActive(-1);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [active]);

  // Placa flotante (escritorio): hacia fuera de la etiqueta si cabe; si no, debajo o encima
  useLayoutEffect(() => {
    const plaque = plaqueRef.current;
    const label = labelRefs.current[active];
    const orbit = orbitRef.current;
    if (!plaque || !label || !orbit || !layout || layout.mobile) return;
    const l = layout.labels[active];
    const o = orbit.getBoundingClientRect();
    const pw = plaque.offsetWidth;
    const ph = plaque.offsetHeight;
    const lw = label.offsetWidth;
    const gap = 14;
    // Espacio libre (px de pantalla) a cada lado de la etiqueta
    const leftEdge = l.align === "right" ? l.x - lw : l.align === "left" ? l.x : l.x - lw / 2;
    const rightEdge = leftEdge + lw;
    const lh = label.offsetHeight;
    // Al lado de la etiqueta, creciendo hacia fuera de la órbita (arriba en las de arriba, abajo en
    // las de abajo) para no tapar las demás etiquetas
    const sideY = l.y < layout.cy - 4 ? l.y + lh / 2 - ph : l.y > layout.cy + 4 ? l.y - lh / 2 : l.y - ph / 2;
    let x: number;
    let y: number;
    if (l.align === "right" && o.left + leftEdge - gap - pw >= 16) {
      x = leftEdge - gap - pw;
      y = sideY;
    } else if (l.align === "left" && o.left + rightEdge + gap + pw <= innerWidth - 16) {
      x = rightEdge + gap;
      y = sideY;
    } else {
      x = Math.min(Math.max(leftEdge + lw / 2 - pw / 2, 16 - o.left), innerWidth - 16 - o.left - pw);
      y = l.y < layout.cy ? l.y + 26 : l.y - 26 - ph;
    }
    // Dentro de la pantalla en vertical
    y = Math.min(Math.max(y, 80 - o.top), innerHeight - 24 - o.top - ph);
    plaque.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }, [active, layout]);

  const open = useCallback((i: number) => {
    window.clearTimeout(leaveTimer.current);
    setActive(i);
  }, []);
  // Al salir de la etiqueta hay un margen para llegar a la placa (y usar sus enlaces)
  const scheduleClose = useCallback(() => {
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => setActive(-1), 220);
  }, []);
  const hoverProps = {
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && window.clearTimeout(leaveTimer.current),
    onPointerLeave: (e: React.PointerEvent) => e.pointerType === "mouse" && scheduleClose(),
  };

  const area = active >= 0 ? skills[active] : null;
  const plaqueContent = area && <PlaqueBody index={active} />;

  return (
    <section id={skillsSection.id} className="relative flex min-h-svh flex-col px-6 pb-16 pt-24 md:pb-24 md:pt-28">
      <div data-text-block="" className="scrim mx-auto max-w-4xl text-center">
        <Reveal>
          <Scramble as="p" className="font-mono text-xs uppercase tracking-[0.2em] text-accent" text={skillsSection.eyebrow} />
        </Reveal>
        <Reveal delay={0.08}>
          <Scramble as="h2" className="mt-4 text-headline" text={skillsSection.title} />
        </Reveal>
        <Reveal delay={0.16}>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-fg/70">{skillsSection.subtitle}</p>
        </Reveal>
      </div>

      {/* Órbita: la esfera la dibuja la escena 3D justo aquí (fitSkillsOrbit) */}
      <div className="relative mx-auto mt-6 flex w-full max-w-6xl flex-1 flex-col">
        <div id="skills-orbit" ref={orbitRef} className="relative min-h-[360px] flex-1 md:min-h-[380px]">
          {/* Líneas del núcleo a cada etiqueta: <div> de 1 × 1 px estirados y girados con transform */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {skills.map((s, i) => (
              <div
                key={s.area}
                ref={(el) => void (lineRefs.current[i] = el)}
                className="absolute left-0 top-0 h-px w-px origin-[0_50%] bg-fg/60 will-change-transform"
                style={{ opacity: 0 }}
              />
            ))}
          </div>

          <ul aria-label={skillsSection.eyebrow}>
            {skills.map((s, i) => (
              <li key={s.area}>
                <AreaLabel
                  ref={(el) => void (labelRefs.current[i] = el)}
                  text={s.area}
                  index={i}
                  active={active === i}
                  pos={layout?.labels[i]}
                  onOpen={open}
                  onToggle={() => setActive((a) => (a === i ? -1 : i))}
                  {...hoverProps}
                />
              </li>
            ))}
          </ul>

          {/* Placa flotante (escritorio) */}
          {layout && !layout.mobile && area && (
            <div ref={plaqueRef} className="absolute left-0 top-0 z-10 w-[300px]" {...hoverProps}>
              <Glass className="rounded-card [--glass-fill:rgb(14_16_20/0.82)] light:[--glass-fill:rgb(14_16_20/0.82)]">
                <div id="skills-plaque" role="region" aria-live="polite" className="p-5">
                  {plaqueContent}
                </div>
              </Glass>
            </div>
          )}
        </div>

        {/* Móvil: la placa va debajo de la órbita, en un hueco fijo (así no salta el scroll) */}
        {layout?.mobile && (
          <div className="mt-2 min-h-[12.5rem]">
            <Glass className="rounded-card [--glass-fill:rgb(14_16_20/0.82)] light:[--glass-fill:rgb(14_16_20/0.82)]">
              <div id="skills-plaque" role="region" aria-live="polite" className="p-5">
                {plaqueContent ?? <p className="text-[15px] text-fg/70">Toca un área para ver sus herramientas y dónde la apliqué.</p>}
              </div>
            </Glass>
          </div>
        )}
      </div>

      <StackLogos />
    </section>
  );
}

type AreaLabelProps = {
  text: string;
  index: number;
  active: boolean;
  pos?: OrbitLabel;
  onOpen: (i: number) => void;
  onToggle: () => void;
  onPointerEnter: (e: React.PointerEvent) => void;
  onPointerLeave: (e: React.PointerEvent) => void;
  ref: (el: HTMLButtonElement | null) => void;
};

/** Etiqueta HUD de un área: monoespaciada, con borde fino; es un botón (cursor, teclado y toque). */
function AreaLabel({ text, index, active, pos, onOpen, onToggle, onPointerEnter, onPointerLeave, ref }: AreaLabelProps) {
  const shift = pos?.align === "right" ? "-100%" : pos?.align === "left" ? "0%" : "-50%";
  const style: CSSProperties = pos
    ? { left: pos.x, top: pos.y, transform: `translate(${shift}, -50%)` }
    : { visibility: "hidden" };
  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={active}
      aria-controls="skills-plaque"
      onPointerEnter={(e) => {
        onPointerEnter(e);
        if (e.pointerType === "mouse") onOpen(index);
      }}
      onPointerLeave={onPointerLeave}
      // Solo el foco de teclado abre la placa (con el dedo, el toque la abre y la cierra)
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && onOpen(index)}
      onClick={(e) => {
        // Con ratón ya se abrió al pasar por encima; el clic no la cierra
        if ((e.nativeEvent as PointerEvent).pointerType === "mouse") return;
        onToggle();
      }}
      style={style}
      className={`absolute z-[5] flex items-center gap-2 whitespace-nowrap rounded-[5px] border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors duration-300 ${
        active ? "border-accent/80 bg-[#06101c] text-fg" : "border-fg/25 bg-black/60 text-fg/85 hover:border-fg/50"
      }`}
    >
      <span className={`size-1.5 rounded-full transition-colors ${active ? "bg-accent shadow-[0_0_8px_var(--accent)]" : "bg-accent/70"}`} />
      {text}
    </button>
  );
}

/** Contenido de la placa: herramientas del área y proyectos donde la apliqué (con enlace a su caso). */
function PlaqueBody({ index }: { index: number }) {
  const s = skills[index];
  return (
    <>
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5cb2ff]">{s.area}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Herramientas">
        {s.tools.map((t) => (
          <li key={t} className="rounded-pill border border-fg/20 px-2.5 py-1 text-[12.5px] text-fg/90">
            {t}
          </li>
        ))}
      </ul>
      <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.16em] text-fg/60">{skillsSection.usedInLabel}</p>
      <ul className="mt-2 space-y-2">
        {s.usedIn.map((u) => {
          const c = u.project ? caseFor(u.project) : undefined;
          const name = u.project ? projectName(u.project) : u.label;
          return (
            <li key={name} className="text-[13.5px] leading-snug text-fg/80">
              {c ? (
                <Link href={`/proyectos/${c.slug}`} className="font-semibold text-fg underline-offset-4 hover:underline">
                  {name}
                </Link>
              ) : (
                <span className="font-semibold text-fg">{name}</span>
              )}
              <span className="text-fg/70"> · {u.detail}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Fila de logos del stack: monocromos; al pasar el cursor (o enfocar) toman su color de marca. */
function StackLogos() {
  return (
    <div className="relative z-[6] mx-auto mt-10 w-full max-w-5xl">
      <p className="text-center font-mono text-[11px] uppercase tracking-[0.18em] text-fg/60">{skillsSection.stackLabel}</p>
      <ul className="mt-5 grid grid-cols-6 justify-items-center gap-x-4 gap-y-5 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-9">
        {stackLogos.map(({ icon, label, color }) => {
          const si = ICONS[icon];
          if (!si) return null;
          return (
            <li key={icon}>
              <span
                tabIndex={0}
                title={label}
                className="stack-logo flex size-10 items-center justify-center rounded-lg text-fg/55 outline-none transition-[color,transform] duration-300"
                style={{ "--brand": color ?? `#${si.hex}` } as CSSProperties}
              >
                <svg role="img" aria-label={label} viewBox="0 0 24 24" className="size-6 fill-current">
                  <path d={si.path} />
                </svg>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
