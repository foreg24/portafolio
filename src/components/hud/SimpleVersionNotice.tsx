"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { world } from "@/lib/world";

const KEY = "cv-notice-dismissed";

/**
 * Aviso discreto: si el navegador no tiene WebGL o la persona prefiere reducir el movimiento,
 * se le sugiere la versión simple (/cv). Se puede cerrar y no vuelve a salir en la sesión.
 */
export function SimpleVersionNotice() {
  const [reason, setReason] = useState<string | null>(null);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(KEY) === "1";
    } catch {}
    if (dismissed) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Se decide tras la carga, cuando World ya comprobó WebGL
    const id = window.setTimeout(() => {
      if (!world.webgl) setReason("Tu navegador no tiene gráficos 3D acelerados, así que el portafolio se muestra sin ellos.");
      else if (reduce) setReason("Tienes activado «reducir movimiento».");
    }, 2500);
    return () => window.clearTimeout(id);
  }, []);

  if (!reason) return null;
  const close = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setReason(null);
  };

  return (
    <div
      role="status"
      className="fixed bottom-14 left-1/2 z-50 flex w-[min(92vw,30rem)] -translate-x-1/2 items-center gap-4 rounded-2xl border border-line/80 bg-bg/90 px-5 py-3 text-sm text-fg/85 shadow-lg backdrop-blur md:bottom-20"
    >
      <p className="flex-1">
        {reason}{" "}
        <Link href="/cv" className="text-accent underline underline-offset-4">
          Ver la versión simple
        </Link>
      </p>
      <button type="button" onClick={close} aria-label="Cerrar aviso" className="-mr-1 p-1 text-muted hover:text-fg">
        ✕
      </button>
    </div>
  );
}
