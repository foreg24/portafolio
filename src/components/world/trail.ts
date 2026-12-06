import * as THREE from "three";

/**
 * Rastro del cursor (o del dedo) para la interacción líquida.
 *
 * Solo se añaden muestras cuando el puntero SE MUEVE: con el cursor quieto no entra nada nuevo
 * y las muestras viejas se apagan solas, así que no queda ninguna "orbe" alrededor del cursor.
 * Cada muestra guarda posición (NDC), velocidad (NDC/s) y edad (s). El shader de partículas
 * recorre las muestras vivas y calcula a partir de ellas la estela, el remolino y la ola.
 */
export const TRAIL_SIZE = 32;
/** Vida de una muestra, en segundos: después se descarta. */
export const TRAIL_LIFE = 2.2;
/** Separación mínima entre muestras: así 32 muestras cubren ~1,5 s de recorrido. */
const MIN_INTERVAL = 0.045;

export type TrailUniforms = {
  uTrail: { value: THREE.Vector4[] }; // x, y, vx, vy
  uTrailAge: { value: number[] };
  uTrailCount: { value: number };
};

export function createTrailUniforms(): TrailUniforms {
  return {
    uTrail: { value: Array.from({ length: TRAIL_SIZE }, () => new THREE.Vector4()) },
    uTrailAge: { value: new Array(TRAIL_SIZE).fill(TRAIL_LIFE) },
    uTrailCount: { value: 0 },
  };
}

type Sample = { x: number; y: number; vx: number; vy: number; born: number };

export class CursorTrail {
  private samples: Sample[] = [];
  private last: { x: number; y: number; t: number } | null = null;
  private vx = 0;
  private vy = 0;
  private lastPush = -1;
  private now = () => performance.now() / 1000;
  private dispose: () => void;

  constructor() {
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // el dedo va por touchmove (sigue llegando aunque la página haga scroll)
      this.feed(e.clientX, e.clientY);
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) this.feed(t.clientX, t.clientY);
    };
    const onEnd = () => {
      this.last = null;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("pointerleave", onEnd);
    this.dispose = () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", onEnd);
      document.removeEventListener("pointerleave", onEnd);
    };
  }

  private feed(clientX: number, clientY: number) {
    const x = (clientX / innerWidth) * 2 - 1;
    const y = -((clientY / innerHeight) * 2 - 1);
    const t = this.now();
    if (this.last) {
      const dt = Math.max(t - this.last.t, 1 / 240);
      // Velocidad suavizada: evita picos por eventos irregulares
      const k = 0.35;
      this.vx += ((x - this.last.x) / dt - this.vx) * k;
      this.vy += ((y - this.last.y) / dt - this.vy) * k;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > 0.05 && t - this.lastPush >= MIN_INTERVAL) {
        this.samples.push({ x, y, vx: this.vx, vy: this.vy, born: t });
        if (this.samples.length > TRAIL_SIZE) this.samples.shift();
        this.lastPush = t;
      }
    }
    this.last = { x, y, t };
  }

  /** Copia las muestras vivas a los uniforms. Se llama una vez por frame. */
  update(u: TrailUniforms) {
    const t = this.now();
    while (this.samples.length && t - this.samples[0].born > TRAIL_LIFE) this.samples.shift();
    const n = this.samples.length;
    for (let i = 0; i < n; i++) {
      const s = this.samples[i];
      u.uTrail.value[i].set(s.x, s.y, s.vx, s.vy);
      u.uTrailAge.value[i] = t - s.born;
    }
    u.uTrailCount.value = n;
  }

  destroy() {
    this.dispose();
  }
}
