/**
 * Geometría del capítulo "Habilidades", compartida por la escena 3D (layout.ts) y el HTML (Skills.tsx).
 * Todo se mide en píxeles dentro del área de la órbita (#skills-orbit): así la esfera de partículas
 * y las etiquetas que flotan a su alrededor siempre coinciden, en cualquier tamaño de pantalla.
 */

export type OrbitLabel = {
  /** Punto de la etiqueta más cercano al núcleo (ahí termina la línea). */
  x: number;
  y: number;
  /** Hacia dónde crece la etiqueta desde ese punto. */
  align: "left" | "right" | "center";
};

/** Escritorio: tres áreas a la izquierda y dos a la derecha, en arco alrededor de la esfera. */
const DESKTOP = [
  { side: -1, y: -0.62 },
  { side: -1, y: 0 },
  { side: -1, y: 0.62 },
  { side: 1, y: -0.36 },
  { side: 1, y: 0.36 },
];

export function orbitLayout(width: number, height: number) {
  const mobile = width < 768;
  // Radio del anillo exterior. Con margen: los anillos que se acercan a la cámara se ven algo mayores
  // (perspectiva), y la esfera nunca debe llegar a la fila de logos de debajo
  const R = mobile ? Math.min(height * 0.25, width * 0.22) : Math.min(height * 0.33, width * 0.19);
  const cx = width / 2;
  const cy = height / 2;
  let labels: OrbitLabel[];
  if (mobile) {
    // Móvil (en el orden de `skills`): una arriba, dos a los lados (en los bordes, sin tapar la esfera)
    // y dos debajo, una junto a la otra
    const below = cy + R + 34;
    labels = [
      { x: cx, y: cy - R - 34, align: "center" },
      { x: cx + R + 12, y: cy, align: "left" },
      { x: cx + 6, y: below, align: "left" },
      { x: cx - 6, y: below, align: "right" },
      { x: cx - R - 12, y: cy, align: "right" },
    ];
  } else {
    labels = DESKTOP.map(({ side, y }) => ({
      // En arco: las de los extremos se acercan un poco a la esfera
      x: cx + side * R * 1.7 * (1 - 0.16 * y * y),
      y: cy + y * R * 1.3,
      align: side < 0 ? ("right" as const) : ("left" as const),
    }));
  }
  return { cx, cy, R, mobile, labels };
}
