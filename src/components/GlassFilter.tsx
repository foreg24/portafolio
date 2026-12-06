"use client";

import { useEffect } from "react";

/**
 * Filtro SVG de refracción para el vidrio. Solo Chromium aplica filtros SVG dentro de
 * backdrop-filter; en el resto de navegadores no se activa y queda solo el desenfoque.
 */
export function GlassFilter() {
  useEffect(() => {
    const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData
      ?.brands;
    const isChromium = brands?.some((b) => b.brand === "Chromium") ?? false;
    // En móvil no: el filtro se recalcula en cada frame de scroll y es caro para la GPU del teléfono.
    const desktop = window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)").matches;
    if (isChromium && desktop) document.documentElement.dataset.refract = "";
    return () => {
      delete document.documentElement.dataset.refract;
    };
  }, []);

  return (
    <svg aria-hidden="true" width="0" height="0" className="pointer-events-none absolute">
      <filter
        id="liquid-glass"
        x="0%"
        y="0%"
        width="100%"
        height="100%"
        colorInterpolationFilters="sRGB"
      >
        {/* Ruido muy suave y de baja frecuencia: ondula el fondo como un vidrio grueso */}
        <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="7" result="noise" />
        <feGaussianBlur in="noise" stdDeviation="3" result="softNoise" />
        <feDisplacementMap in="SourceGraphic" in2="softNoise" scale="38" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
