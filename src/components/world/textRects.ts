import * as THREE from "three";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Bloques de texto (elementos con `data-text-block`), en coordenadas NDC.
 * El shader atenúa las partículas que caen dentro de estos rectángulos, sobre todo durante
 * las transiciones, para que el texto siempre se lea.
 *
 * Rendimiento: las posiciones se MIDEN solo al cargar, al cambiar el tamaño y en cada refresh
 * de ScrollTrigger. En cada frame solo se resta el scroll actual (window.scrollY no fuerza layout).
 * Así no hay lecturas de layout por frame que compitan con las animaciones.
 */
export const MAX_TEXT_RECTS = 6;

/** GLSL: uniforms y función textMask(ndc) → 1 dentro de algún bloque (con margen), 0 fuera, borde suave. */
export const textMaskGLSL = /* glsl */ `
  uniform vec4 uTextRect[${MAX_TEXT_RECTS}];
  uniform int uTextCount;
  float textMask(vec2 ndc) {
    float m = 0.0;
    for (int i = 0; i < ${MAX_TEXT_RECTS}; i++) {
      if (i >= uTextCount) break;
      vec4 r = uTextRect[i];
      vec2 c = (r.xy + r.zw) * 0.5;
      // Margen y borde amplios: el brillo (bloom) de partículas cercanas tampoco debe llegar al texto
      vec2 h = (r.zw - r.xy) * 0.5 + vec2(0.08);
      vec2 q = abs(ndc - c) - h;
      m = max(m, 1.0 - smoothstep(0.0, 0.2, max(q.x, q.y)));
    }
    return m;
  }
`;

export type TextRectUniforms = {
  uTextRect: { value: THREE.Vector4[] }; // minX, minY, maxX, maxY (NDC)
  uTextCount: { value: number };
};

export function createTextRectUniforms(): TextRectUniforms {
  return {
    uTextRect: { value: Array.from({ length: MAX_TEXT_RECTS }, () => new THREE.Vector4()) },
    uTextCount: { value: 0 },
  };
}

/** Un bloque medido. Si está dentro de un contenedor sticky, su posición depende del tramo sticky. */
type Block = {
  left: number;
  right: number;
  /** Posición en el documento (bloques normales) */
  top: number;
  height: number;
  /** Bloques dentro de un sticky (top: 0): tramo de la sección y desplazamiento dentro del sticky */
  sticky?: { sectionTop: number; sectionBottom: number; stickyHeight: number; offset: number };
};

export class TextRects {
  private blocks: Block[] = [];
  private timer: number;
  private onRefresh = () => this.measure();

  constructor() {
    this.measure();
    ScrollTrigger.addEventListener("refresh", this.onRefresh);
    window.addEventListener("resize", this.onRefresh);
    document.fonts?.ready.then(this.onRefresh);
    // Tras la hidratación y las primeras animaciones de entrada
    this.timer = window.setTimeout(this.onRefresh, 1500);
  }

  private measure() {
    const y = window.scrollY;
    this.blocks = [...document.querySelectorAll<HTMLElement>("[data-text-block]")].map((el) => {
      const r = el.getBoundingClientRect();
      const block: Block = { left: r.left, right: r.right, top: r.top + y, height: r.height };
      const stickyEl = el.closest<HTMLElement>("[data-sticky]");
      const section = stickyEl?.parentElement;
      if (stickyEl && section) {
        const s = section.getBoundingClientRect();
        const k = stickyEl.getBoundingClientRect();
        block.sticky = {
          sectionTop: s.top + y,
          sectionBottom: s.bottom + y,
          stickyHeight: k.height,
          offset: r.top - k.top,
        };
      }
      return block;
    });
  }

  /** Por frame: solo aritmética con el scroll actual. */
  update(u: TextRectUniforms) {
    const y = window.scrollY;
    const W = innerWidth;
    const H = innerHeight;
    let n = 0;
    for (const b of this.blocks) {
      if (n >= MAX_TEXT_RECTS) break;
      let top: number;
      if (b.sticky) {
        // Contenedor sticky con top: 0, limitado al tramo de su sección
        const s = b.sticky;
        const stickyTop = Math.min(Math.max(s.sectionTop - y, 0), s.sectionBottom - s.stickyHeight - y);
        top = stickyTop + s.offset;
      } else {
        top = b.top - y;
      }
      const bottom = top + b.height;
      if (bottom < 0 || top > H) continue;
      u.uTextRect.value[n].set((b.left / W) * 2 - 1, 1 - (bottom / H) * 2, (b.right / W) * 2 - 1, 1 - (top / H) * 2);
      n++;
    }
    u.uTextCount.value = n;
  }

  destroy() {
    ScrollTrigger.removeEventListener("refresh", this.onRefresh);
    window.removeEventListener("resize", this.onRefresh);
    window.clearTimeout(this.timer);
  }
}
