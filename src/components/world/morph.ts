import * as THREE from "three";
import { FIRE_SHAPE, ORBIT_RINGS, ORBIT_SHAPE, PORTRAIT_SHAPE, SHAPE_COUNT, type ShapeSet } from "./shapes";

const RINGS = ORBIT_RINGS.length;
import { textMaskGLSL, type TextRectUniforms } from "./textRects";
import { TRAIL_SIZE, type TrailUniforms } from "./trail";

/* Simplex noise 3D (Ashima Arts / Stefan Gustavson, licencia MIT) y curl a partir de él */
const noise = /* glsl */ `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
  // Campo de un potencial vectorial → su rotacional es un flujo sin divergencia ("curl noise")
  vec3 potential(vec3 p) {
    return vec3(snoise(p), snoise(p + vec3(31.4, 17.2, 5.3)), snoise(p + vec3(-11.7, 41.9, 23.1)));
  }
  vec3 curl(vec3 p) {
    const float e = 0.1;
    vec3 dx = vec3(e, 0.0, 0.0), dy = vec3(0.0, e, 0.0), dz = vec3(0.0, 0.0, e);
    vec3 px0 = potential(p - dx), px1 = potential(p + dx);
    vec3 py0 = potential(p - dy), py1 = potential(p + dy);
    vec3 pz0 = potential(p - dz), pz1 = potential(p + dz);
    return vec3(
      (py1.z - py0.z) - (pz1.y - pz0.y),
      (pz1.x - pz0.x) - (px1.z - px0.z),
      (px1.y - px0.y) - (py1.x - py0.x)
    ) / (2.0 * e);
  }
`;

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uMorph;       // 0 = inicio … 7 = contacto (con decimales durante las transiciones)
  uniform float uMotion;      // 0 con "reducir movimiento"
  uniform float uFocus;       // distancia de la cámara a la figura actual
  uniform float uDisperse;    // amplitud de la dispersión a mitad de transición
  uniform float uOpacity;
  uniform vec3 uCenter[${SHAPE_COUNT}];
  uniform vec3 uOffset[${SHAPE_COUNT}];
  uniform mat3 uBasis[${SHAPE_COUNT}];
  uniform float uScale[${SHAPE_COUNT}];
  uniform float uSpin[${SHAPE_COUNT}];
  uniform float uAspect;
  uniform float uTanHalf;     // tan(fov / 2): pasa de NDC a unidades de vista

  // Estela del cursor: posición y velocidad (NDC) de las últimas muestras, y su edad en segundos
  uniform vec4 uTrail[${TRAIL_SIZE}];
  uniform float uTrailAge[${TRAIL_SIZE}];
  uniform int uTrailCount;

  // Bloques de texto visibles (NDC): aquí las partículas se atenúan
  ${textMaskGLSL}
  uniform float uTextRest;    // atenuación en reposo (durante las transiciones es casi total)
  uniform float uPortrait;    // 0 → 1: las partículas del retrato ceden el paso a la foto real
  uniform float uExit;        // 0 → 1: salida a otra página (las partículas se dispersan y se apagan)

  // Habilidades: eje de giro de cada anillo y cuánto se ilumina (el área elegida en el HTML)
  uniform vec3 uRingAxis[${RINGS}];
  uniform float uRingFocus[${RINGS}];
  uniform float uRingAny;     // 0 → 1: hay un área elegida (los demás anillos se atenúan)
  attribute float aRing;      // anillo de la esfera orbital (-1: núcleo o polvo)

  ${Array.from({ length: SHAPE_COUNT - 1 }, (_, k) => `attribute vec3 aS${k + 1};`).join(" ")}
  attribute vec4 aData;       // semilla, terreno del planeta, brillo, retraso

  varying vec3 vColor;
  varying float vAlpha;

  ${noise}

  // Coloca una forma local en el mundo: giro propio, escala, orientación hacia la cámara y centro.
  // uSpin > 0: giro continuo (rad/s). uSpin < 0: oscilación suave (para figuras que no deben verse de canto).
  vec3 place(vec3 l, int k) {
    float s = uSpin[k];
    float a = s >= 0.0 ? uTime * s * uMotion : sin(uTime * -s) * 0.45 * uMotion;
    float c = cos(a), sn = sin(a);
    l = vec3(c * l.x + sn * l.z, l.y, -sn * l.x + c * l.z);
    return uCenter[k] + uOffset[k] + uBasis[k] * (l * uScale[k]);
  }

  // Avance de la transición hacia la forma k, escalonado por partícula (no se mueven todas a la vez)
  float stage(float k, float delay) {
    float t = clamp((uMorph - (k - 1.0)) * 1.6 - delay * 0.6, 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  // Desplazamiento líquido en pantalla (NDC con x corregida por el aspecto).
  // Cada muestra de la estela empuja en la dirección del movimiento, añade un remolino a su alrededor
  // y emite una ola circular que se expande y se apaga. La envolvente sube rápido y baja despacio:
  // las partículas siguen el gesto con algo de inercia y vuelven a su forma sin rebotar.
  vec2 liquid(vec2 ndc) {
    vec2 disp = vec2(0.0);
    for (int i = 0; i < ${TRAIL_SIZE}; i++) {
      if (i >= uTrailCount) break;
      float age = uTrailAge[i];
      vec4 s = uTrail[i];
      vec2 d = ndc - s.xy;
      d.x *= uAspect;
      float r2 = dot(d, d);
      if (r2 > 0.25) continue; // fuera del alcance (radio 0.5)
      vec2 v = s.zw;
      v.x *= uAspect;
      float speed = min(length(v), 6.0);
      float env = (1.0 - exp(-age * 9.0)) * exp(-age * 1.9);

      // 1) arrastre en la dirección del movimiento, cerca de la trayectoria
      float near = exp(-r2 / 0.022);
      disp += v * near * env * 0.055;

      // 2) remolino: giro alrededor del punto de paso, sentido según el lado de la trayectoria
      vec2 tangent = vec2(-d.y, d.x) / max(sqrt(r2), 1e-3);
      float side = sign(d.x * v.y - d.y * v.x);
      disp += tangent * side * exp(-r2 / 0.035) * env * speed * 0.024;

      // 3) ola: un anillo que se expande desde el punto de paso y se disipa
      float ringR = age * 0.32;
      float ring = exp(-pow(sqrt(r2) - ringR, 2.0) / 0.002) * exp(-age * 2.6);
      disp += (d / max(sqrt(r2), 1e-3)) * ring * speed * 0.02;
    }
    float len = length(disp);
    return len > 0.26 ? disp * (0.26 / len) : disp;
  }

  // Rotación de Rodrigues: v alrededor del eje unitario k
  vec3 rotAxis(vec3 v, vec3 k, float a) {
    float c = cos(a), sn = sin(a);
    return v * c + cross(k, v) * sn + k * dot(k, v) * (1.0 - c);
  }

  // Esfera orbital: cada anillo gira sobre su eje, a su propio ritmo
  vec3 orbit(vec3 l) {
    if (aRing < 0.0) return l;
    int r = int(aRing + 0.5);
    float speed = 0.16 + 0.05 * aRing;
    return rotAxis(l, uRingAxis[r], uTime * speed * uMotion * (mod(aRing, 2.0) < 0.5 ? 1.0 : -1.0));
  }

  void main() {
    float seed = aData.x;
    float delay = aData.w;

    vec3 p = place(position, 0);
    ${Array.from({ length: SHAPE_COUNT - 1 }, (_, i) => `p = mix(p, place(aS${i + 1}, ${i + 1}), stage(${i + 1}.0, delay));`).join("\n    ")}

    // Dispersión: máxima a mitad de la transición de cada partícula, nula en reposo
    float k = floor(uMorph);
    float local = stage(k + 1.0, delay);
    float scatter = sin(local * 3.14159) * uDisperse;
    // Ruido curl solo durante la transición (es lo caro); en reposo, una respiración barata
    // Al salir hacia otra página, todas se dispersan a la vez (y se apagan, ver vAlpha)
    scatter += uExit * uExit * 9.0;
    if (scatter > 0.001) {
      vec3 flow = curl(p * 0.09 + vec3(0.0, uTime * 0.03, seed * 0.5));
      p += flow * scatter;
    }
    float tb = uTime * 0.6 + seed * 6.2832;
    p += vec3(sin(tb), cos(tb * 1.3), sin(tb * 0.7)) * 0.05 * uMotion;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 ndc = clip.xy / max(clip.w, 1e-4);

    // Estela líquida del cursor (NDC → unidades de vista a la profundidad de la partícula)
    if (uTrailCount > 0 && uMotion > 0.0) {
      vec2 disp = liquid(ndc);
      mv.xy += disp * (-mv.z) * uTanHalf;
    }

    float dist = max(-mv.z, 0.001);
    gl_Position = projectionMatrix * mv;

    // ── Color ──
    float bright = aData.z;
    float planetW = 1.0 - clamp(abs(uMorph - ${FIRE_SHAPE}.0), 0.0, 1.0);
    float portraitW = 1.0 - clamp(abs(uMorph - ${PORTRAIT_SHAPE}.0), 0.0, 1.0);
    float terrain = aData.y;
    float isFire = step(0.75, terrain);
    float isLand = step(0.25, terrain);
    // En el planeta: tierra brillante, océano tenue
    bright = mix(bright, mix(0.28, 1.0, isLand), planetW);

    vec3 ice = vec3(0.84, 0.9, 0.98) * bright;
    // Las partículas más cercanas a la cámara toman el azul (HDR > 1: el bloom las recoge)
    float near = smoothstep(uFocus + 1.2, uFocus - 2.5, dist);
    vec3 col = mix(ice, vec3(0.161, 0.592, 1.0) * 1.9, near * 0.9);

    // Focos de fuego en Flarelet
    float fire = isFire * planetW;
    float flick = 0.55 + 0.45 * sin(uTime * 9.0 + seed * 50.0) * sin(uTime * 3.3 + seed * 17.0);
    col = mix(col, vec3(1.0, 0.478, 0.102) * (1.4 + 1.2 * flick), fire);

    // Habilidades: el anillo del área elegida se ilumina en azul; los demás se atenúan
    float orbitW = 1.0 - clamp(abs(uMorph - ${ORBIT_SHAPE}.0), 0.0, 1.0);
    float glow = 0.0;
    float dimRing = 1.0;
    if (orbitW > 0.0 && aRing >= 0.0) {
      glow = uRingFocus[int(aRing + 0.5)] * orbitW;
      dimRing = 1.0 - uRingAny * 0.55 * orbitW * (1.0 - glow);
      col = mix(col, vec3(0.42, 0.74, 1.0) * 2.4, glow);
    }

    float size = uSize * (0.7 + bright * 0.7) * (1.0 + fire * 0.9) * (1.0 + glow * 0.6);
    gl_PointSize = min(size * uPixelRatio * (14.0 / dist), 10.0 * uPixelRatio);

    float fadeNear = smoothstep(1.0, 3.0, dist);
    float fadeFar = 1.0 - smoothstep(55.0, 90.0, dist);
    // Legibilidad: dentro de los bloques de texto, las partículas en tránsito casi desaparecen
    // y las que están en reposo se atenúan (uTextRest)
    float inText = uTextCount > 0 ? textMask(ndc) : 0.0;
    float transit = sin(local * 3.14159);
    float textFade = 1.0 - inText * max(transit * 0.98, uTextRest);
    // En "Sobre mí" las partículas se funden con la foto real (queda un polvo tenue)
    float portraitFade = 1.0 - portraitW * uPortrait * 0.88;
    vAlpha = fadeNear * fadeFar * uOpacity * textFade * portraitFade * dimRing * (1.0 - uExit);
    vColor = col;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, d);
    gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
  }
`;

/** Colocación de las figuras: la comparten las partículas, el hielo y la foto (ver layout.ts). */
export type FigureUniforms = {
  uCenter: { value: THREE.Vector3[] };
  /** Desplazamiento extra por figura (p. ej. el parallax de la foto en "Sobre mí"). */
  uOffset: { value: THREE.Vector3[] };
  uBasis: { value: THREE.Matrix3[] };
  uScale: { value: number[] };
  uSpin: { value: number[] };
};

export function createFigureUniforms(): FigureUniforms {
  return {
    uCenter: { value: Array.from({ length: SHAPE_COUNT }, () => new THREE.Vector3()) },
    uOffset: { value: Array.from({ length: SHAPE_COUNT }, () => new THREE.Vector3()) },
    uBasis: { value: Array.from({ length: SHAPE_COUNT }, () => new THREE.Matrix3()) },
    uScale: { value: new Array(SHAPE_COUNT).fill(1) },
    uSpin: { value: new Array(SHAPE_COUNT).fill(0) },
  };
}

export type MorphUniforms = {
  uTime: { value: number };
  uPixelRatio: { value: number };
  uSize: { value: number };
  uMorph: { value: number };
  uMotion: { value: number };
  uFocus: { value: number };
  uDisperse: { value: number };
  uOpacity: { value: number };
  uAspect: { value: number };
  uTanHalf: { value: number };
  uTextRest: { value: number };
  uPortrait: { value: number };
  uExit: { value: number };
  uRingAxis: { value: THREE.Vector3[] };
  uRingFocus: { value: number[] };
  uRingAny: { value: number };
} & FigureUniforms &
  TrailUniforms &
  TextRectUniforms;

export function createMorph(
  set: ShapeSet,
  opts: {
    pixelRatio: number;
    reduceMotion: boolean;
    mobile: boolean;
    fov: number;
    textRects: TextRectUniforms;
    figures: FigureUniforms;
    trail: TrailUniforms;
  },
) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(set.shapes[0], 3));
  for (let k = 1; k < SHAPE_COUNT; k++) geometry.setAttribute(`aS${k}`, new THREE.BufferAttribute(set.shapes[k], 3));
  geometry.setAttribute("aData", new THREE.BufferAttribute(set.data, 4));
  geometry.setAttribute("aRing", new THREE.BufferAttribute(set.ring, 1));

  const uniforms: MorphUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: opts.pixelRatio },
    uSize: { value: opts.mobile ? 2.0 : 1.6 },
    uMorph: { value: 0 },
    uMotion: { value: opts.reduceMotion ? 0 : 1 },
    uFocus: { value: 14 },
    uDisperse: { value: opts.reduceMotion ? 0 : 3.2 },
    uOpacity: { value: opts.mobile ? 0.75 : 0.85 },
    uAspect: { value: 1 },
    uTanHalf: { value: Math.tan((opts.fov * Math.PI) / 360) },
    uTextRest: { value: 0.9 },
    uPortrait: { value: 0 },
    uExit: { value: 0 },
    uRingAxis: { value: ORBIT_RINGS.map((r) => new THREE.Vector3(...r.axis)) },
    uRingFocus: { value: new Array(RINGS).fill(0) },
    uRingAny: { value: 0 },
    // Compartidos: colocación de figuras, estela del cursor y bloques de texto (se actualizan una vez por frame)
    ...opts.figures,
    ...opts.trail,
    // Compartidos con las estrellas: se actualizan una sola vez por frame
    ...opts.textRects,
  };

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  return { geometry, material, uniforms };
}
