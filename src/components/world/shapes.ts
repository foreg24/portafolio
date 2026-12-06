import * as THREE from "three";

/*
 * Formas generadas por código, en coordenadas locales:
 *   x → derecha de la pantalla, y → arriba, z → hacia la cámara.
 * Salvo que se indique otra cosa, cada forma mide ~2 de alto (y ∈ [-1, 1]);
 * layout.ts la escala y la coloca en el mundo.
 */

/** Una forma por capítulo con sección (inicio … contacto), en el mismo orden que `chapters`. */
export const SHAPE_COUNT = 10;
export const PORTRAIT_SHAPE = 2; // Sobre mí
export const FIRE_SHAPE = 4; // Flarelet
export const ORBIT_SHAPE = 8; // Habilidades

export type ShapeSet = {
  count: number;
  /** Una posición por forma (Float32Array de count*3). */
  shapes: Float32Array[];
  /** Por partícula: semilla, terreno del planeta (0 océano · 0.5 tierra · 1 fuego), brillo, retraso de la transición. */
  data: Float32Array;
  /** Por partícula: anillo de la esfera orbital (0-4) o -1 si es del núcleo o del polvo. */
  ring: Float32Array;
};

/* ───────────── Ruido de valor 3D (suficiente para deformar y repartir continentes) ───────────── */

function hash(x: number, y: number, z: number) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
const smooth = (t: number) => t * t * (3 - 2 * t);
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
  const l = THREE.MathUtils.lerp;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return (
    l(
      l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
      l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf),
      zf,
    ) * 2 - 1
  );
}
const fbm = (p: THREE.Vector3, f: number) =>
  noise3(p.x * f, p.y * f, p.z * f) * 0.65 + noise3(p.x * f * 2.1, p.y * f * 2.1, p.z * f * 2.1) * 0.35;

const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const randomDirection = (out: THREE.Vector3) => {
  const u = rand(-1, 1);
  const a = rand(0, Math.PI * 2);
  const r = Math.sqrt(1 - u * u);
  return out.set(r * Math.cos(a), u, r * Math.sin(a));
};

/* ───────────────────────────── Formas ───────────────────────────── */

/** 1 · Inicio: cristal (icosaedro deformado con ruido). Caras + aristas marcadas. */
function crystal(n: number, out: Float32Array) {
  const geo = new THREE.IcosahedronGeometry(1, 0).toNonIndexed();
  const pos = geo.getAttribute("position");
  const faces = pos.count / 3;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const f = Math.floor(Math.random() * faces);
    a.fromBufferAttribute(pos, f * 3);
    b.fromBufferAttribute(pos, f * 3 + 1);
    c.fromBufferAttribute(pos, f * 3 + 2);
    if (Math.random() < 0.35) {
      // arista: hace legible la forma del cristal
      const t = Math.random();
      const e = Math.floor(Math.random() * 3);
      p.copy(e === 0 ? a : e === 1 ? b : c).lerp(e === 0 ? b : e === 1 ? c : a, t);
    } else {
      let u = Math.random(), v = Math.random();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      p.copy(a).addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v);
    }
    p.multiplyScalar(1 + 0.16 * fbm(p, 1.3));
    p.y *= 1.28; // alargado, como una gota/cristal
    p.multiplyScalar(1 / 1.42);
    out.set([p.x, p.y, p.z], i * 3);
  }
  geo.dispose();
}

/** 2 · Manifiesto: nube amplia y algo aplanada (radio 1). La cámara la atraviesa. */
function dust(n: number, out: Float32Array) {
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    randomDirection(p).multiplyScalar(Math.cbrt(Math.random()));
    p.y *= 0.55;
    out.set([p.x, p.y, p.z], i * 3);
  }
}

/** 4 · Cifras: tres anillos (radio 1), separados 2.6. En horizontal o, en móvil, apilados. */
export const RING_SPACING = 2.6;
function rings(n: number, out: Float32Array, vertical: boolean) {
  for (let i = 0; i < n; i++) {
    const k = (i % 3) - 1;
    const a = rand(0, Math.PI * 2);
    const b = rand(0, Math.PI * 2);
    const tube = 0.05 + Math.pow(Math.random(), 2) * 0.12;
    const r = 1 + tube * Math.cos(b);
    const x = r * Math.cos(a) + (vertical ? 0 : k * RING_SPACING);
    const y = r * Math.sin(a) + (vertical ? -k * RING_SPACING : 0);
    out.set([x, y, tube * Math.sin(b)], i * 3);
  }
}

/** 5 · Flarelet: planeta (radio 1) con continentes por ruido; devuelve qué partículas son fuego. */
function planet(n: number, out: Float32Array, data: Float32Array) {
  const p = new THREE.Vector3();
  const land: number[] = [];
  for (let i = 0; i < n; i++) {
    randomDirection(p);
    const isLand = fbm(p, 1.6) > 0.08;
    const atmosphere = Math.random() < 0.07;
    const r = atmosphere ? rand(1.04, 1.18) : 1 + rand(-0.008, 0.008);
    out.set([p.x * r, p.y * r, p.z * r], i * 3);
    // Canal "terreno": 0 océano/atmósfera, 0.5 tierra, 1 fuego. El shader lo usa solo en el planeta
    // (la tierra brilla más que el océano y así se leen los continentes).
    if (isLand && !atmosphere) {
      data[i * 4 + 1] = 0.5;
      land.push(i);
    }
  }
  // Fuego: 4 % del total, elegido al azar entre la tierra
  const fires = Math.min(land.length, Math.round(n * 0.04));
  for (let j = 0; j < fires; j++) {
    const pick = j + Math.floor(Math.random() * (land.length - j));
    [land[j], land[pick]] = [land[pick], land[j]];
    data[land[j] * 4 + 1] = 1;
  }
}

/** 6 · BiomorfIA: doble hélice orgánica con peldaños. */
function helix(n: number, out: Float32Array) {
  const turns = 2.2;
  const rungs = 26;
  for (let i = 0; i < n; i++) {
    let x: number, y: number, z: number;
    if (Math.random() < 0.8) {
      const t = Math.random();
      const strand = Math.random() < 0.5 ? 0 : Math.PI;
      const ang = t * Math.PI * 2 * turns + strand;
      const radius = 0.42 * (1 + 0.1 * Math.sin(t * 17));
      const j = 0.035;
      x = Math.cos(ang) * radius + rand(-j, j);
      z = Math.sin(ang) * radius + rand(-j, j);
      y = (t - 0.5) * 2 + rand(-j, j);
    } else {
      const k = Math.floor(Math.random() * rungs);
      const t = (k + 0.5) / rungs;
      const ang = t * Math.PI * 2 * turns;
      const s = rand(-1, 1);
      const radius = 0.42;
      x = Math.cos(ang) * radius * s;
      z = Math.sin(ang) * radius * s;
      y = (t - 0.5) * 2 + rand(-0.01, 0.01);
    }
    out.set([x, y, z], i * 3);
  }
}

/** 7 · Banco de Alimentos: corazón 3D con volumen (curva paramétrica clásica). */
function heart(n: number, out: Float32Array) {
  for (let i = 0; i < n; i++) {
    const t = rand(0, Math.PI * 2);
    const hx = (16 * Math.pow(Math.sin(t), 3)) / 17;
    const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
    const surface = Math.random() < 0.7;
    const r = surface ? rand(0.92, 1) : Math.sqrt(Math.random()) * 0.92;
    const depth = Math.sqrt(Math.max(0, 1 - r * r)) * 0.42;
    const z = surface ? (Math.random() < 0.5 ? -1 : 1) * depth : rand(-depth, depth);
    // centrado: la curva va de y≈-1 a y≈0.73
    out.set([hx * r * 1.08, (hy * r + 0.13) * 1.08, z], i * 3);
  }
}

/** 8 · Trankas: cinta de Möbius, inclinada para que se lea el giro. */
function mobius(n: number, out: Float32Array) {
  const tilt = new THREE.Matrix4().makeRotationX(-1.0);
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = rand(0, Math.PI * 2);
    const edge = Math.random() < 0.3;
    const v = edge ? (Math.random() < 0.5 ? -0.42 : 0.42) : rand(-0.42, 0.42);
    p.set((1 + v * Math.cos(u / 2)) * Math.cos(u), (1 + v * Math.cos(u / 2)) * Math.sin(u), v * Math.sin(u / 2));
    p.applyMatrix4(tilt).multiplyScalar(0.92);
    out.set([p.x, p.y, p.z], i * 3);
  }
}

/**
 * 9 · Habilidades: esfera orbital. Un núcleo denso y cinco anillos inclinados (uno por área),
 * como un átomo. Radio exterior 1. Cada anillo gira sobre su propio eje en el shader (uRingAxis).
 */
export const ORBIT_RINGS: { radius: number; axis: [number, number, number] }[] = (() => {
  // Normales repartidas para que los anillos se crucen como las órbitas de un átomo
  const tilt = (ax: number, az: number) => {
    const v = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(ax, 0, az));
    return [v.x, v.y, v.z] as [number, number, number];
  };
  return [
    { radius: 1, axis: tilt(1.25, 0.2) },
    { radius: 0.9, axis: tilt(0.55, 1.05) },
    { radius: 0.8, axis: tilt(-0.6, 0.95) },
    { radius: 0.7, axis: tilt(1.0, -0.9) },
    { radius: 0.6, axis: tilt(0.15, -0.25) },
  ];
})();

function orbital(n: number, out: Float32Array, ring: Float32Array) {
  const p = new THREE.Vector3();
  const u = new THREE.Vector3();
  const w = new THREE.Vector3();
  const axes = ORBIT_RINGS.map((r) => new THREE.Vector3(...r.axis));
  for (let i = 0; i < n; i++) {
    const pick = Math.random();
    if (pick < 0.16) {
      // Núcleo: esfera densa con el centro más poblado
      randomDirection(p).multiplyScalar(0.2 * Math.pow(Math.random(), 0.6));
      ring[i] = -1;
    } else if (pick < 0.24) {
      // Polvo tenue alrededor
      randomDirection(p).multiplyScalar(rand(0.25, 1.25));
      ring[i] = -1;
    } else {
      const k = Math.floor(Math.random() * ORBIT_RINGS.length);
      const n0 = axes[k];
      // Base del plano del anillo
      u.set(1, 0, 0);
      if (Math.abs(n0.x) > 0.9) u.set(0, 0, 1);
      u.cross(n0).normalize();
      w.copy(n0).cross(u);
      const a = rand(0, Math.PI * 2);
      const r = ORBIT_RINGS[k].radius * (1 + rand(-0.018, 0.018));
      p.copy(u).multiplyScalar(Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r).addScaledVector(n0, rand(-0.015, 0.015));
      ring[i] = k;
    }
    out.set([p.x, p.y, p.z], i * 3);
  }
}

/** Imagen RGBA para muestrear (foto o silueta de marcador). */
export type PortraitImage = { data: Uint8ClampedArray; width: number; height: number };

/**
 * 3 · Sobre mí: la foto muestreada como partículas. Las zonas más luminosas y opacas reciben más
 * partículas, así se leen los rasgos. Alto 2 (y ∈ [-1, 1]); x proporcional al aspecto de la imagen.
 */
function portrait(n: number, out: Float32Array, img: PortraitImage) {
  const { data, width: W, height: H } = img;
  const cells: number[] = [];
  const weights: number[] = [];
  let total = 0;
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) {
      const i = (y * W + x) * 4;
      const a = data[i + 3] / 255;
      if (a < 0.4) continue;
      const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      const w = a * (0.15 + lum);
      cells.push(x, y);
      total += w;
      weights.push(total);
    }
  const half = H / 2;
  for (let i = 0; i < n; i++) {
    // Muestreo proporcional al peso (búsqueda binaria sobre la suma acumulada)
    const r = Math.random() * total;
    let lo = 0, hi = weights.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (weights[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const px = cells[lo * 2] + rand(-1, 1);
    const py = cells[lo * 2 + 1] + rand(-1, 1);
    out.set([(px - W / 2) / half, -(py - half) / half, rand(-0.03, 0.03)], i * 3);
  }
}

/** 10 · Contacto: el texto muestreado de un canvas 2D. Normalizado a x ∈ [-1, 1]. */
function text(n: number, out: Float32Array, label: string, fontFamily: string) {
  const W = 1800, H = 420;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = 300;
  ctx.font = `700 ${size}px ${fontFamily}`;
  const w = ctx.measureText(label).width;
  if (w > W * 0.95) {
    size *= (W * 0.95) / w;
    ctx.font = `700 ${size}px ${fontFamily}`;
  }
  ctx.fillText(label, W / 2, H / 2);
  const img = ctx.getImageData(0, 0, W, H).data;
  const filled: number[] = [];
  let minX = W, maxX = 0;
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2)
      if (img[(y * W + x) * 4 + 3] > 128) {
        filled.push(x, y);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
  const half = Math.max(1, (maxX - minX) / 2);
  const cx = (minX + maxX) / 2;
  for (let i = 0; i < n; i++) {
    const k = Math.floor(Math.random() * (filled.length / 2)) * 2;
    const x = (filled[k] + rand(-1, 1) - cx) / half;
    const y = -(filled[k + 1] + rand(-1, 1) - H / 2) / half;
    out.set([x, y, rand(-0.025, 0.025)], i * 3);
  }
}

/* ───────────────────────────── Conjunto ───────────────────────────── */

export function buildShapes(
  count: number,
  opts: { mobile: boolean; contactLabel: string; fontFamily: string; portrait: PortraitImage },
): ShapeSet {
  const shapes = Array.from({ length: SHAPE_COUNT }, () => new Float32Array(count * 3));
  const data = new Float32Array(count * 4);
  const ring = new Float32Array(count).fill(-1);
  for (let i = 0; i < count; i++) {
    data[i * 4] = Math.random(); // semilla
    data[i * 4 + 1] = 0; // terreno (lo rellena planet)
    data[i * 4 + 2] = rand(0.45, 1); // brillo
    data[i * 4 + 3] = Math.random(); // retraso de la transición
  }
  crystal(count, shapes[0]);
  dust(count, shapes[1]);
  portrait(count, shapes[PORTRAIT_SHAPE], opts.portrait);
  rings(count, shapes[3], opts.mobile);
  planet(count, shapes[FIRE_SHAPE], data);
  helix(count, shapes[5]);
  heart(count, shapes[6]);
  mobius(count, shapes[7]);
  orbital(count, shapes[ORBIT_SHAPE], ring);
  text(count, shapes[9], opts.contactLabel, opts.fontFamily);
  return { count, shapes, data, ring };
}

/**
 * Figura de un proyecto sola (para el fondo de las páginas de caso de estudio).
 * Devuelve posiciones (alto 2) y, para Flarelet, el canal de terreno (fuego / tierra).
 */
export function projectFigure(project: string, count: number) {
  const positions = new Float32Array(count * 3);
  const data = new Float32Array(count * 4);
  switch (project) {
    case "flarelet":
      planet(count, positions, data);
      break;
    case "biomorfia":
      helix(count, positions);
      break;
    case "banco":
      heart(count, positions);
      break;
    default:
      mobius(count, positions);
  }
  const terrain = new Float32Array(count);
  for (let i = 0; i < count; i++) terrain[i] = data[i * 4 + 1];
  return { positions, terrain };
}
