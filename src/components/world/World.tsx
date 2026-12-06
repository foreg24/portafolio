"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { chapters } from "@/content";
import { hasAcceleratedWebGL } from "@/lib/webgl";
import { markFirstFrame, world } from "@/lib/world";

// three.js, R3F y el postprocesado se cargan aparte, sin bloquear el HTML.
const WorldCanvas = dynamic(() => import("./WorldCanvas"), { ssr: false });

/** Capa 3D fija detrás de todo el sitio. Con `?debug` muestra el capítulo y el progreso. */
export function World({ photo }: { photo?: string }) {
  const reduceMotion = useReducedMotion() ?? false;
  const [mobile, setMobile] = useState<boolean | null>(null);
  const [debug, setDebug] = useState(false);
  // Diagnóstico de rendimiento: ?nobloom quita el postprocesado, ?nomorph las partículas centrales,
  // ?noice el hielo, ?nofog los bancos de niebla del cielo
  const [flags, setFlags] = useState({ effects: true, morph: true, ice: true, fog: true });
  // Perfil bajo: sin postprocesado, así que la viñeta se hace con CSS
  const [low, setLow] = useState(false);

  useEffect(() => {
    // Sin WebGL acelerado (sin WebGL o solo por software) no se monta el canvas: se sugiere la versión
    // simple (SimpleVersionNotice). ?gl=software fuerza el 3D aunque sea por software (pruebas).
    world.webgl = hasAcceleratedWebGL() || new URLSearchParams(location.search).get("gl") === "software";
    // Diagnóstico: ?no3d no monta la escena (para medir lo que cuesta solo el HTML)
    if (new URLSearchParams(location.search).has("no3d")) world.webgl = false;
    if (!world.webgl) {
      markFirstFrame(); // la pantalla de carga no espera a una escena que no va a existir
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- solo se sabe en el cliente
    setMobile(!window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)").matches);
    const params = new URLSearchParams(location.search);
    const isDebug = params.has("debug");
    setDebug(isDebug);
    setFlags({
      effects: !params.has("nobloom"),
      morph: !params.has("nomorph"),
      ice: !params.has("noice"),
      fog: !params.has("nofog"),
    });
    // Con ?debug, el estado del mundo queda accesible desde la consola (window.__world)
    if (isDebug) (window as unknown as { __world: typeof world }).__world = world;
  }, []);

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        {mobile !== null && (
          <WorldCanvas mobile={mobile} reduceMotion={reduceMotion} photo={photo} {...flags} onProfile={(p) => setLow(p === "bajo")} />
        )}
        {low && (
          <div
            className="absolute inset-0"
            style={{ background: "radial-gradient(ellipse 75% 70% at 50% 50%, transparent 55%, rgb(0 0 0 / 0.55) 100%)" }}
          />
        )}
      </div>
      {debug && <DebugHud />}
    </>
  );
}

function DebugHud() {
  const ref = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const tick = () => {
      const i = Math.round(world.u);
      if (ref.current)
        ref.current.textContent =
          `capítulo  ${chapters[Math.min(i, chapters.length - 1)].label}\n` +
          `scroll    ${(world.progress * 100).toFixed(1)} %\n` +
          `curva u   ${world.u.toFixed(2)} / ${chapters.length - 1}\n` +
          `entrada   ${(world.intro * 100).toFixed(0)} %`;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
  return (
    <pre
      ref={ref}
      className="fixed bottom-4 left-4 z-[95] rounded-xl bg-black/70 px-4 py-3 font-mono text-[11px] leading-relaxed text-fg/90"
    />
  );
}
