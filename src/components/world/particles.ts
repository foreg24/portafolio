import * as THREE from "three";
import { textMaskGLSL } from "./textRects";

/** Azul de acento en lineal, multiplicado > 1 para que el bloom lo recoja (y nada más). */
const ACCENT = new THREE.Color("#2997ff");

export type ParticleData = {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  seeds: Float32Array;
};

type Writer = (i: number, p: THREE.Vector3, blueChance: number) => void;

function allocate(count: number): ParticleData & { write: Writer } {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const write: Writer = (i, p, blueChance) => {
    positions.set([p.x, p.y, p.z], i * 3);
    if (Math.random() < blueChance) {
      const k = 1.6 + Math.random() * 1.4; // HDR: por encima de 1 → brilla con el bloom
      colors.set([ACCENT.r * k, ACCENT.g * k, ACCENT.b * k], i * 3);
    } else {
      const v = 0.5 + Math.random() * 0.4; // blanco helado, siempre < 1: no brilla
      colors.set([v * 0.96, v * 0.98, v], i * 3);
    }
    sizes[i] = 0.6 + Math.pow(Math.random(), 3) * 2.4;
    seeds[i] = Math.random();
  };
  return { positions, colors, sizes, seeds, write };
}

const randomDirection = (out: THREE.Vector3) => {
  const u = Math.random() * 2 - 1;
  const a = Math.random() * Math.PI * 2;
  const r = Math.sqrt(1 - u * u);
  return out.set(r * Math.cos(a), u, r * Math.sin(a));
};

/** Estrellas de fondo a lo largo del recorrido de la cámara: un tubo hueco para no atravesar partículas. */
export function pathDust(curve: THREE.Curve<THREE.Vector3>, count: number): ParticleData {
  const d = allocate(count);
  const base = new THREE.Vector3();
  const dir = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    curve.getPoint(Math.random(), base);
    randomDirection(dir);
    dir.y *= 0.6;
    const radius = 3.5 + Math.pow(Math.random(), 0.7) * 22;
    base.addScaledVector(dir.normalize(), radius);
    d.write(i, base, 0.07);
  }
  return d;
}

export const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uMotion;
  uniform float uDim;
  ${textMaskGLSL}
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aSeed;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float t = uTime * 0.15 + aSeed * 6.2831;
    p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.12 * uMotion;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float dist = max(-mv.z, 0.001);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * aSize * uPixelRatio * (12.0 / dist), 14.0 * uPixelRatio);

    float near = smoothstep(2.0, 7.0, dist);          // se apaga al pasar junto a la cámara
    float far = 1.0 - smoothstep(40.0, 70.0, dist);   // y en la distancia
    float twinkle = 1.0 - 0.3 * uMotion * (0.5 + 0.5 * sin(uTime * 1.6 + aSeed * 40.0));
    // Detrás de los bloques de texto, casi apagadas
    vec2 ndc = gl_Position.xy / max(gl_Position.w, 1e-4);
    float inText = uTextCount > 0 ? textMask(ndc) : 0.0;
    vAlpha = near * far * twinkle * uDim * (1.0 - 0.9 * inText);
    vColor = aColor;
  }
`;

export const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
  }
`;
