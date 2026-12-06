import type { ReactNode } from "react";

type SectionProps = {
  id?: string;
  children: ReactNode;
  /** Ancho del contenido: "default" para texto y tarjetas, "wide" para rejillas grandes. */
  width?: "default" | "wide";
  /**
   * Capítulo a pantalla completa: ocupa al menos el alto de la pantalla y centra su contenido.
   * Así cada capítulo empieza justo donde acaba el anterior, sin franjas vacías.
   */
  chapter?: boolean;
  /**
   * Solo con `chapter`: en móvil deja libre la parte superior de la pantalla para la figura 3D
   * (el texto empieza debajo). Desde md, el contenido vuelve a centrarse.
   */
  figureSpace?: boolean;
  className?: string;
};

const widths = {
  default: "max-w-5xl",
  wide: "max-w-7xl",
};

/** Contenedor de sección. */
export function Section({ id, children, width = "default", chapter = false, figureSpace = false, className = "" }: SectionProps) {
  const spacing = !chapter
    ? "py-28 sm:py-36 lg:py-44"
    : figureSpace
      ? "flex min-h-svh items-start pb-24 pt-[42svh] md:items-center md:py-24"
      : "flex min-h-svh items-center py-24";
  return (
    <section id={id} className={`px-6 ${spacing} ${className}`}>
      <div className={`mx-auto w-full ${widths[width]}`}>{children}</div>
    </section>
  );
}
