import * as THREE from "three";
import { createTextRectUniforms, textMaskGLSL, type TextRectUniforms } from "./textRects";

/**
 * Fragmentos de hielo: una caja cortada por 2-4 planos aleatorios.
 * Resultado: poliedros convexos con caras planas y aristas afiladas (sin biseles).
 *
 * UV: las caras "escarchadas" (≈35 %) reciben coordenadas planas que repiten la textura;
 * las demás apuntan a un parche liso que se pinta en la esquina de la textura (FROST_CLEAR_UV),
 * así esas caras quedan pulidas: rugosidad baja y normal sin relieve.
 */
export const FROST_CLEAR_UV = 0.006;

type Poly = THREE.Vector3[];

function clip(poly: Poly, n: THREE.Vector3, d: number, cap: THREE.Vector3[]): Poly {
  const out: Poly = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = n.dot(a) - d;
    const db = n.dot(b) - d;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const p = a.clone().lerp(b, da / (da - db));
      out.push(p);
      cap.push(p.clone());
    }
  }
  return out;
}

function boxFaces(): Poly[] {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const h = 0.5;
  // Vértices en sentido antihorario vistos desde fuera
  return [
    [v(h, -h, -h), v(h, h, -h), v(h, h, h), v(h, -h, h)], // +x
    [v(-h, -h, h), v(-h, h, h), v(-h, h, -h), v(-h, -h, -h)], // -x
    [v(-h, h, -h), v(-h, h, h), v(h, h, h), v(h, h, -h)], // +y
    [v(-h, -h, h), v(-h, -h, -h), v(h, -h, -h), v(h, -h, h)], // -y
    [v(-h, -h, h), v(h, -h, h), v(h, h, h), v(-h, h, h)], // +z
    [v(h, -h, -h), v(-h, -h, -h), v(-h, h, -h), v(h, h, -h)], // -z
  ];
}

function randomUnit(rng: () => number) {
  const u = rng() * 2 - 1;
  const a = rng() * Math.PI * 2;
  const r = Math.sqrt(1 - u * u);
  return new THREE.Vector3(r * Math.cos(a), u, r * Math.sin(a));
}

/** Generador pseudoaleatorio con semilla (las variantes salen iguales en cada carga). */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param seed   semilla de la variante
 * @param opts.cuts        número de planos de corte (por defecto 2-4 al azar; 0 = caja limpia)
 * @param opts.frostFaces  índices de cara con escarcha (por defecto ≈25 % al azar)
 */
export function fragmentGeometry(seed: number, opts: { cuts?: number; frostFaces?: number[] } = {}) {
  const rng = mulberry32(seed);
  let faces = boxFaces();
  const cuts = opts.cuts ?? 2 + Math.floor(rng() * 3); // 2-4 planos
  for (let c = 0; c < cuts; c++) {
    const n = randomUnit(rng);
    const d = 0.14 + rng() * 0.26;
    const cap: THREE.Vector3[] = [];
    faces = faces.map((f) => clip(f, n, d, cap)).filter((f) => f.length >= 3);
    // Tapa: los puntos de corte ordenados alrededor de su centro (antihorario visto desde +n)
    const uniq: THREE.Vector3[] = [];
    for (const p of cap) if (!uniq.some((q) => q.distanceToSquared(p) < 1e-10)) uniq.push(p);
    if (uniq.length >= 3) {
      const center = uniq.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(uniq.length);
      const t1 = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
      const t2 = new THREE.Vector3().crossVectors(n, t1);
      const ang = (p: THREE.Vector3) => {
        const q = p.clone().sub(center);
        return Math.atan2(q.dot(t2), q.dot(t1));
      };
      uniq.sort((a, b) => ang(a) - ang(b));
      faces.push(uniq);
    }
  }

  // Centrar y normalizar (la mayor dimensión mide 1; una caja limpia queda de 1×1×1)
  const all = faces.flat();
  const box = new THREE.Box3().setFromPoints(all);
  const mid = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const k = cuts === 0 ? 1 : 1 / Math.max(size.x, size.y, size.z);
  for (const p of all) p.sub(mid).multiplyScalar(k);

  // aBary: coordenadas baricéntricas por vértice. aEdge: qué lados del triángulo son aristas reales
  // de la cara (no las diagonales del abanico). El shader del borde dibuja solo las reales.
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], bary: number[] = [], edge: number[] = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  faces.forEach((f, faceIndex) => {
    e1.subVectors(f[1], f[0]);
    e2.subVectors(f[2], f[0]);
    fn.crossVectors(e1, e2).normalize();
    const frosty = opts.frostFaces ? opts.frostFaces.includes(faceIndex) : rng() < 0.25;
    const t1 = new THREE.Vector3().crossVectors(fn, Math.abs(fn.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
    const t2 = new THREE.Vector3().crossVectors(fn, t1);
    const ox = rng(), oy = rng();
    for (let i = 1; i < f.length - 1; i++) {
      // Lados opuestos a cada vértice: (fi, fi+1) siempre es arista; (f0, fi) solo en el primer
      // triángulo; (fi+1, f0) solo en el último
      const real = [1, i + 1 === f.length - 1 ? 1 : 0, i === 1 ? 1 : 0];
      [f[0], f[i], f[i + 1]].forEach((p, j) => {
        pos.push(p.x, p.y, p.z);
        nor.push(fn.x, fn.y, fn.z);
        if (frosty) uv.push(p.dot(t1) + ox, p.dot(t2) + oy);
        else uv.push(FROST_CLEAR_UV, FROST_CLEAR_UV);
        bary.push(j === 0 ? 1 : 0, j === 1 ? 1 : 0, j === 2 ? 1 : 0);
        edge.push(real[0], real[1], real[2]);
      });
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aBary", new THREE.Float32BufferAttribute(bary, 3));
  g.setAttribute("aEdge", new THREE.Float32BufferAttribute(edge, 3));
  g.computeBoundingSphere();
  return g;
}

/**
 * Luz del hielo que se dibuja encima (aditiva y en HDR para que el bloom la toque un poco):
 * - aristas finas y brillantes (solo las reales de cada cara), lo que más lo hace leer como hielo/vidrio
 * - un borde de Fresnel sutil en las caras que se ven de canto
 */
export function rimMaterial(textRects?: TextRectUniforms) {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec3 aBary;
      attribute vec3 aEdge;
      varying float vRim;
      varying vec3 vBary;
      varying vec3 vEdge;
      varying vec2 vNdc;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vec4 wp = m * vec4(position, 1.0);
        vec3 n = normalize(mat3(m) * normal);
        vec3 v = normalize(cameraPosition - wp.xyz);
        vRim = pow(1.0 - abs(dot(n, v)), 4.0);
        vBary = aBary;
        vEdge = aEdge;
        gl_Position = projectionMatrix * viewMatrix * wp;
        vNdc = gl_Position.xy / gl_Position.w;
      }`,
    fragmentShader: /* glsl */ `
      ${textMaskGLSL}
      varying vec2 vNdc;
      uniform float uStrength;
      uniform float uEdge;
      varying float vRim;
      varying vec3 vBary;
      varying vec3 vEdge;
      void main() {
        // Distancia (en coordenadas baricéntricas) a la arista real más cercana
        vec3 d = mix(vec3(1e3), vBary, step(0.5, vEdge));
        float dist = min(d.x, min(d.y, d.z));
        float w = fwidth(dist) * 1.4;
        float line = 1.0 - smoothstep(0.0, w, dist);
        // Detrás de los bloques de texto el brillo se apaga (el contraste del texto manda)
        float protect = 1.0 - (uTextCount > 0 ? textMask(vNdc) : 0.0) * 0.9;
        vec3 col = vec3(0.8, 0.92, 1.0) * (vRim * uStrength + line * uEdge) * protect;
        gl_FragColor = vec4(col, 1.0);
      }`,
    uniforms: {
      uStrength: { value: 1.4 },
      uEdge: { value: 1.25 },
      ...(textRects ?? createTextRectUniforms()),
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}
