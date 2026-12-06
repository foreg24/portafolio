import type { Metadata } from "next";
import { Button } from "@/components/Button";
import { site } from "@/content";

export const metadata: Metadata = {
  title: `Página no encontrada · ${site.shortName}`,
  robots: { index: false },
};

/** Partículas fijas (deterministas) para el fondo: anillo inclinado y polvo, como en el sitio. */
const DOTS = (() => {
  let s = 3;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 140 }, (_, i) => {
    const ring = i % 3 !== 0;
    const a = rnd() * Math.PI * 2;
    const r = ring ? 1 + (rnd() - 0.5) * 0.05 : 0.3 + rnd() * 1.3;
    return {
      x: 50 + Math.cos(a) * r * 30,
      y: 50 + Math.sin(a) * r * (ring ? 9 : 26),
      size: 1.5 + rnd() * 2,
      o: 0.25 + rnd() * 0.6,
      blue: rnd() > 0.75,
    };
  });
})();

/** 404 con el estilo del sitio: niebla, partículas y un botón para volver. */
export default function NotFound() {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 50% 55%, rgb(20 60 110 / 0.55) 0%, rgb(4 18 31 / 0.5) 45%, transparent 75%), #000",
        }}
      >
        {DOTS.map((d, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${d.x}%`,
              top: `${d.y}%`,
              width: d.size,
              height: d.size,
              opacity: d.o,
              background: d.blue ? "#5cb2ff" : "#e6f0ff",
            }}
          />
        ))}
      </div>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#5cb2ff]">Error 404</p>
      <h1 className="mt-5 text-headline">Esta página se perdió en la niebla.</h1>
      <p className="mt-5 max-w-md text-lead text-fg/75">La dirección no existe o cambió. Vuelve al portafolio y sigue desde ahí.</p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Button href="/">Volver al inicio</Button>
        <Button href="/cv" variant="secondary">
          Ver la hoja de vida
        </Button>
      </div>
    </main>
  );
}
