"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Glass } from "@/components/Glass";
import { nav, site } from "@/content";
import { motionTokens } from "@/lib/motion";
import { useReady } from "@/lib/world";

/** Cápsula de vidrio flotante y centrada. En móvil, los enlaces van en un panel de vidrio desplegable. */
export function Nav() {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  // Oculta durante la pantalla de carga; aparece cuando termina
  const ready = useReady();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <motion.header
      data-nav=""
      className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center px-4 sm:top-5"
      initial={false}
      animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.5, ease: motionTokens.ease }}
      style={{ visibility: ready ? "visible" : "hidden" }}
    >
      <Glass
        as="nav"
        aria-label="Principal"
        className="pointer-events-auto w-full max-w-md rounded-pill sm:w-auto sm:max-w-none"
      >
        <div className="flex h-[var(--nav-height)] items-center justify-between gap-10 pl-6 pr-3 sm:pr-6">
          <Link href="#inicio" className="text-sm font-semibold tracking-[-0.01em] text-fg">
            {site.shortName}
          </Link>

          <ul className="hidden items-center gap-7 sm:flex">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-[13px] text-fg/75 transition-colors duration-300 hover:text-fg">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-full text-fg sm:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              {[6, 12].map((y, i) => (
                <line
                  key={y}
                  x1="2" x2="16" y1={open ? 9 : y} y2={open ? 9 : y}
                  stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
                  className="origin-center transition-transform duration-300"
                  style={{ transform: open ? `rotate(${i ? -45 : 45}deg)` : "none" }}
                />
              ))}
            </svg>
          </button>
        </div>
      </Glass>

      <AnimatePresence>
        {open && (
          <motion.div
            className="pointer-events-auto mt-2 w-full max-w-md sm:hidden"
            initial={reduceMotion ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.4, ease: motionTokens.ease }}
          >
            {/* Más opaco que la cápsula: aquí debajo suele haber titulares grandes que distraen */}
            <Glass className="rounded-card [--glass-fill:rgb(20_20_22/0.78)] light:[--glass-fill:rgb(255_255_255/0.82)]">
              <ul id="menu-movil" className="flex flex-col p-4">
                {nav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block px-2 py-2.5 text-2xl font-semibold tracking-[-0.02em] text-fg"
                      onClick={() => setOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Glass>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
