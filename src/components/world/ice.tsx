"use client";

import { MeshTransmissionMaterial, useFBO } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { chapters, stats } from "@/content";
import { world } from "@/lib/world";
import { fragmentGeometry, mulberry32, rimMaterial } from "./fragments";
import type { TextRectUniforms } from "./textRects";
import type { TrailUniforms } from "./trail";

const LAST = chapters.length - 1;
const CH = Object.fromEntries(chapters.map((c, i) => [c.id, i])) as Record<string, number>;
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
const v3 = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);
const VARIANTS = 5;

/* ───────────────────────── Registro y búfer de transmisión compartido ───────────────────────── */

/** Objetos de hielo: se ocultan mientras se dibuja lo que hay detrás para refractarlo. */
const iceObjects = new Set<THREE.Object3D>();
const iceVisible = { shards: false, monoliths: false };

/**
 * Dibuja la escena SIN el hielo (partículas, niebla, rayos…) en un búfer a media resolución,
 * una sola vez por frame y solo cuando hay hielo en pantalla. Todo el hielo lee este búfer:
 * así refracta lo que tiene detrás sin que cada material vuelva a dibujar la escena.
 */
export function useIceBuffer(enabled: boolean) {
  const { size, viewport } = useThree();
  const scale = Math.min(viewport.dpr, 1.5) * 0.5;
  const fbo = useFBO(Math.max(2, Math.round(size.width * scale)), Math.max(2, Math.round(size.height * scale)), {
    samples: 0,
    depthBuffer: true,
  });
  useFrame(({ gl, scene, camera }) => {
    if (!enabled || (!iceVisible.shards && !iceVisible.monoliths)) return;
    for (const o of iceObjects) o.visible = false;
    gl.setRenderTarget(fbo);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    for (const o of iceObjects) o.visible = (o.userData.wantVisible as boolean | undefined) ?? true;
  }, 0.5); // después de colocar el hielo (prioridad 0), antes del postprocesado (prioridad 1)
  return fbo.texture;
}

function useRegister(ref: React.RefObject<THREE.Object3D | null>) {
  useEffect(() => {
    const o = ref.current;
    if (!o) return;
    iceObjects.add(o);
    return () => {
      iceObjects.delete(o);
    };
  }, [ref]);
}

/** Visibilidad deseada (el búfer la restaura después de dibujar sin hielo). */
const setVisible = (o: THREE.Object3D | null, v: boolean) => {
  if (!o) return;
  o.visible = v;
  o.userData.wantVisible = v;
};

/* ───────────────────────── Texturas de escarcha ───────────────────────── */

export type FrostMaps = { gray: THREE.Texture; normal: THREE.Texture };

/**
 * Carga la escarcha (escala de grises, repetible) y genera su mapa de normales con un filtro de Sobel.
 * En la esquina se pinta un parche liso (rugosidad baja, normal plana): las caras de hielo pulido lo
 * usan, y solo algunas caras muestran la escarcha (ver fragments.ts).
 */
export function useFrostMaps(url: string): FrostMaps | null {
  const [maps, setMaps] = useState<FrostMaps | null>(null);
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const W = img.naturalWidth, H = img.naturalHeight;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(img, 0, 0);
      const PATCH = 36; // px: parche liso en la esquina
      const grayData = g.getImageData(0, 0, W, H);
      const src = grayData.data;
      for (let y = 0; y < PATCH; y++)
        for (let x = 0; x < PATCH; x++) {
          const i = (y * W + x) * 4;
          src[i] = src[i + 1] = src[i + 2] = 30; // rugosidad ≈ 0.12 × base
        }
      g.putImageData(grayData, 0, 0);
      const at = (x: number, y: number) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
      const out = new Uint8Array(W * H * 4);
      const strength = 2.2;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          if (x < PATCH && y < PATCH) {
            out[i] = 128; out[i + 1] = 128; out[i + 2] = 255; out[i + 3] = 255;
            continue;
          }
          const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
          const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
          const nx = -gx * strength, ny = -gy * strength;
          const len = Math.hypot(nx, ny, 1);
          out[i] = (nx / len * 0.5 + 0.5) * 255;
          out[i + 1] = (ny / len * 0.5 + 0.5) * 255;
          out[i + 2] = (1 / len * 0.5 + 0.5) * 255;
          out[i + 3] = 255;
        }
      const normal = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
      const gray = new THREE.CanvasTexture(c);
      for (const t of [normal, gray]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(2.5, 2.5); // 2-3 repeticiones por bloque: cristales finos
        t.anisotropy = 4;
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.needsUpdate = true;
      }
      gray.colorSpace = THREE.NoColorSpace;
      setMaps({ gray, normal });
    };
    img.src = url;
    return () => {
      alive = false;
    };
  }, [url]);
  return maps;
}

/* ───────────────────────── Material de hielo ───────────────────────── */

function IceMaterial({
  frost,
  lowQuality,
  thickness,
  buffer,
  attenuationDistance = 1.8,
}: {
  frost: FrostMaps | null;
  lowQuality: boolean;
  thickness: number;
  buffer: THREE.Texture;
  attenuationDistance?: number;
}) {
  const maps = frost ? { roughnessMap: frost.gray, normalMap: frost.normal, normalScale: new THREE.Vector2(0.6, 0.6) } : {};
  if (lowQuality) {
    // Sin transmisión (cuando el equipo no llega a 40 fps): hielo translúcido casi incoloro
    return (
      <meshPhysicalMaterial
        color="#eef5ff"
        roughness={0.5}
        metalness={0}
        clearcoat={1}
        clearcoatRoughness={0.1}
        transparent
        opacity={0.28}
        depthWrite={false}
        envMapIntensity={2}
        {...maps}
      />
    );
  }
  return (
    <MeshTransmissionMaterial
      buffer={buffer}
      samples={3}
      transmission={0.98}
      thickness={thickness}
      roughness={0.36} // × la textura: ≈0.04 en caras pulidas, ≈0.2 en caras escarchadas
      ior={1.31}
      chromaticAberration={0.03}
      anisotropicBlur={0}
      distortion={0}
      temporalDistortion={0}
      color="#dcebff"
      attenuationColor="#9cc9ff"
      attenuationDistance={attenuationDistance}
      // Menos reflejo difuso (evita el gris "plástico"); el barniz da destellos nítidos
      envMapIntensity={1.1}
      specularIntensity={1}
      clearcoat={1}
      clearcoatRoughness={0.08}
      depthWrite={false}
      {...maps}
    />
  );
}

/* ───────────────────────── Fragmentos: flotan, se ensamblan, se dispersan ───────────────────────── */

type Slot = {
  variant: number;
  size: number; // 0.3x … 3x
  aspect: THREE.Vector3; // proporciones (esquirla alargada o bloque)
  spin: THREE.Vector3;
  rot0: THREE.Euler;
  /** Visible en el inicio (los demás llegan desde fuera de la pantalla para completar el túnel). */
  hero: boolean;
  /** Posición en pantalla en el inicio (0-1) y profundidad relativa al plano del cristal. */
  sx: number; sy: number; dz: number;
  ring: number; phi: number; delay: number;
  bob: number;
};

/** Parámetros aleatorios de cada fragmento (fuera del render; con semilla, siempre iguales). */
function makeSlots(heroCount: number, extra: number, seed = 7): Slot[] {
  const rng = mulberry32(seed);
  const r = (a: number, b: number) => a + rng() * (b - a);
  const total = heroCount + extra;
  const slots: Slot[] = [];
  for (let i = 0; i < total; i++) {
    const shard = rng() < 0.45;
    // Tamaños muy variados: de 0.3x a 3x (más pequeños que grandes)
    const size = 0.3 + Math.pow(rng(), 1.8) * 2.7;
    slots.push({
      variant: 0,
      size,
      aspect: shard ? new THREE.Vector3(r(0.35, 0.55), r(1.6, 2.6), r(0.35, 0.6)) : new THREE.Vector3(r(0.9, 1.4), r(0.7, 1.1), r(0.8, 1.2)),
      spin: new THREE.Vector3(r(-0.2, 0.2), r(-0.25, 0.25), r(-0.15, 0.15)),
      rot0: new THREE.Euler(r(0, 6.28), r(0, 6.28), r(0, 6.28)),
      hero: i < heroCount,
      sx: 0, sy: 0, dz: r(-2.5, 1.2),
      ring: i % 3,
      phi: (Math.floor(i / 3) / Math.ceil(total / 3)) * Math.PI * 2 + (i % 3) * 0.35,
      delay: rng(),
      bob: r(0, 6.28),
    });
  }
  // Variantes por tamaño: cada malla agrupa fragmentos de tamaño parecido (y su grosor de transmisión)
  const sorted = [...slots].sort((a, b) => a.size - b.size);
  sorted.forEach((s, i) => (s.variant = Math.min(VARIANTS - 1, Math.floor((i / sorted.length) * VARIANTS))));
  return slots;
}

const docBox = (el: HTMLElement) => {
  let top = 0, left = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
    top += e.offsetTop;
    left += e.offsetLeft;
  }
  return { l: left, t: top, r: left + el.offsetWidth, b: top + el.offsetHeight };
};

/**
 * Coloca los fragmentos del inicio en pantalla FUERA de la caja del texto (nombre, subtítulo y
 * botones) y de la barra, con margen según su tamaño. Si un intento cae sobre el texto, prueba otro.
 */
function layoutHeroSlots(slots: Slot[], unitPx: number) {
  const W = innerWidth, H = innerHeight;
  const boxes = [{ l: W / 2 - 320, t: 0, r: W / 2 + 320, b: 96 }]; // barra de navegación
  // El nombre es un bloque ancho: se mide el ancho real de su línea de letras
  const name = document.getElementById("hero-name");
  if (name) {
    const b = docBox(name);
    const range = document.createRange();
    range.selectNodeContents(name);
    const r = range.getBoundingClientRect();
    boxes.push({ l: r.left, t: b.t, r: r.right, b: b.b });
  }
  const details = document.getElementById("hero-details");
  if (details) boxes.push(docBox(details));

  const rng = mulberry32(99);
  for (const s of slots) s.sx = s.sy = -1;
  for (const s of slots) {
    if (!s.hero) {
      // Fuera de pantalla, a los lados: llegarán volando al túnel
      const side = rng() < 0.5 ? -1 : 1;
      s.sx = 0.5 + side * (0.75 + rng() * 0.3);
      s.sy = 0.15 + rng() * 0.7;
      continue;
    }
    const radius = unitPx * s.size * Math.max(s.aspect.x, s.aspect.y) * 0.62 + 14;
    let placed = false;
    for (let attempt = 0; attempt < 500 && !placed; attempt++) {
      const x = 16 + rng() * (W - 32), y = 60 + rng() * (H - 90);
      const hit = boxes.some((b) => x + radius > b.l && x - radius < b.r && y + radius > b.t && y - radius < b.b);
      const crowded = slots.some((o) => o !== s && o.hero && o.sx >= 0 && Math.hypot(o.sx * W - x, o.sy * H - y) < radius * 1.5);
      if (!hit && !crowded) {
        s.sx = x / W;
        s.sy = y / H;
        placed = true;
      }
    }
    if (!placed) {
      // Sin sitio libre (pantallas pequeñas): se queda fuera de pantalla
      s.sx = rng() < 0.5 ? -0.3 : 1.3;
      s.sy = rng();
    }
  }
}

/**
 * Fragmentos de hielo.
 * - Inicio: 12-16 flotan alrededor del cristal, fuera de la caja del texto; giran y reaccionan a la estela.
 * - Inicio → manifiesto: se ensamblan (con otros que llegan de fuera) en tres anillos, un túnel como un
 *   iglú, que la cámara atraviesa; después se dispersan.
 * Todo depende de world.u, que sale del mismo ScrollTrigger que mueve la cámara.
 */
export function IceShards({
  heroCount,
  extra,
  trail,
  textRects,
  frost,
  lowQuality,
  reduceMotion,
  buffer,
}: {
  heroCount: number;
  extra: number;
  trail: TrailUniforms;
  textRects: TextRectUniforms;
  frost: FrostMaps | null;
  lowQuality: boolean;
  reduceMotion: boolean;
  buffer: THREE.Texture;
}) {
  const group = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]);
  const rims = useRef<(THREE.InstancedMesh | null)[]>([]);
  const { camera, size } = useThree();
  useRegister(group);

  const geometries = useMemo(() => Array.from({ length: VARIANTS }, (_, i) => fragmentGeometry(11 + i * 37)), []);
  const rim = useMemo(() => rimMaterial(textRects), [textRects]);
  const slots = useMemo(() => makeSlots(heroCount, extra), [heroCount, extra]);
  const byVariant = useMemo(() => Array.from({ length: VARIANTS }, (_, v) => slots.filter((s) => s.variant === v)), [slots]);
  // Grosor de la transmisión según el tamaño medio de cada grupo: los grandes se ven más azules
  const thickness = useMemo(
    () => byVariant.map((g) => 0.25 + (g.reduce((a, s) => a + s.size, 0) / Math.max(1, g.length)) * 0.55),
    [byVariant],
  );

  // Cámara del inicio: para pasar de posiciones en pantalla a posiciones en el mundo
  const heroCam = useMemo(() => {
    const c = chapters[CH.inicio].camera;
    return { target: v3(c.target), dist: v3(c.position).distanceTo(v3(c.target)) };
  }, []);
  const unit = useRef(0.4); // tamaño de un fragmento 1x (unidades 3D)

  useEffect(() => {
    const relayout = () => {
      const fov = (camera as THREE.PerspectiveCamera).fov;
      const worldPerPx = (2 * heroCam.dist * Math.tan((fov * Math.PI) / 360)) / innerHeight;
      const unitPx = Math.min(innerWidth, innerHeight) * 0.07; // fragmento 1x ≈ 7 % de la pantalla
      unit.current = unitPx * worldPerPx;
      layoutHeroSlots(slots, unitPx);
    };
    relayout();
    window.addEventListener("resize", relayout);
    document.fonts?.ready.then(relayout);
    const id = window.setTimeout(relayout, 600);
    return () => {
      window.removeEventListener("resize", relayout);
      window.clearTimeout(id);
    };
  }, [slots, camera, heroCam]);

  // Túnel: centrado en el recorrido de la cámara entre inicio y manifiesto
  const tunnel = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(chapters.map((c) => v3(c.camera.position)), false, "centripetal");
    const uT = CH.inicio + 0.8;
    const center = curve.getPoint(uT / LAST);
    const tangent = curve.getTangent(uT / LAST).normalize();
    const right = tangent.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const up = right.clone().cross(tangent).normalize();
    return { center, tangent, right, up, radius: 2.6, spacing: 2 };
  }, []);

  const springs = useMemo(() => slots.map(() => ({ off: new THREE.Vector3(), vel: new THREE.Vector3() })), [slots]);
  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(), q: new THREE.Quaternion(), qa: new THREE.Quaternion(), qb: new THREE.Quaternion(),
      e: new THREE.Euler(), p: new THREE.Vector3(), pa: new THREE.Vector3(), pb: new THREE.Vector3(),
      s: new THREE.Vector3(), sb: new THREE.Vector3(), radial: new THREE.Vector3(), ndc: new THREE.Vector3(),
      target: new THREE.Vector3(),
    }),
    [],
  );
  const time = useRef(0);
  const counters = useMemo(() => new Array(VARIANTS).fill(0), []);

  useFrame((_, delta) => {
    const d = Math.min(delta, 1 / 20);
    time.current += reduceMotion ? 0 : d;
    const u = world.u;
    const t = time.current;

    const exit = smooth(CH.inicio + 0.88, CH.manifiesto + 0.12, u);
    const visible = exit < 0.999;
    iceVisible.shards = visible;
    setVisible(group.current, visible);
    if (!visible) return;

    const fov = (camera as THREE.PerspectiveCamera).fov;
    const tanHalf = Math.tan((fov * Math.PI) / 360);
    const aspect = size.width / size.height;
    const n = trail.uTrailCount.value;
    counters.fill(0);

    slots.forEach((slot, i) => {
      // 1) Inicio: posición en pantalla → mundo (en su profundidad, mirando de frente como la cámara del inicio)
      const depth = heroCam.dist - slot.dz;
      const hh = depth * tanHalf, hw = hh * aspect;
      const bobY = Math.sin(t * 0.5 + slot.bob) * 0.12 * unit.current;
      tmp.pa.set(
        heroCam.target.x + (slot.sx * 2 - 1) * hw,
        heroCam.target.y + (1 - slot.sy * 2) * hh + bobY,
        heroCam.target.z + slot.dz,
      );
      tmp.e.set(slot.rot0.x + slot.spin.x * t, slot.rot0.y + slot.spin.y * t, slot.rot0.z + slot.spin.z * t);
      tmp.qa.setFromEuler(tmp.e);
      tmp.s.copy(slot.aspect).multiplyScalar(slot.size * unit.current);

      // 2) Túnel: anillos perpendiculares al recorrido, cada fragmento mirando al eje
      const T = tunnel;
      tmp.radial.copy(T.right).multiplyScalar(Math.cos(slot.phi)).addScaledVector(T.up, Math.sin(slot.phi));
      tmp.pb.copy(T.center).addScaledVector(T.tangent, (slot.ring - 1) * T.spacing).addScaledVector(tmp.radial, T.radius);
      tmp.target.copy(tmp.radial).cross(T.tangent);
      tmp.m.makeBasis(tmp.target, tmp.radial, T.tangent);
      tmp.qb.setFromRotationMatrix(tmp.m);
      // Bloques del túnel, conservando algo del tamaño propio de cada fragmento
      tmp.sb.set(1.9, 0.75, 0.95).multiplyScalar(0.75 + Math.min(slot.size, 2.2) * 0.2);

      const k = smooth(CH.inicio + 0.02 + slot.delay * 0.08, CH.inicio + 0.3 + slot.delay * 0.08, u);
      tmp.p.lerpVectors(tmp.pa, tmp.pb, k);
      tmp.p.addScaledVector(T.up, Math.sin(k * Math.PI) * 1.2);
      tmp.q.slerpQuaternions(tmp.qa, tmp.qb, k);
      tmp.s.lerp(tmp.sb, k);

      // 3) Al pasar la cámara, se abren hacia fuera y se encogen
      tmp.p.addScaledVector(tmp.radial, exit * 5);
      tmp.s.multiplyScalar(1 - exit);

      // Reacción a la estela (solo mientras flotan en el inicio)
      const sp = springs[i];
      tmp.target.set(0, 0, 0);
      if (n > 0 && k < 0.5 && !reduceMotion) {
        tmp.ndc.copy(tmp.p).project(camera);
        let dx = 0, dy = 0;
        for (let j = 0; j < n; j++) {
          const s = trail.uTrail.value[j];
          const age = trail.uTrailAge.value[j];
          const ox = (tmp.ndc.x - s.x) * aspect, oy = tmp.ndc.y - s.y;
          const r2 = ox * ox + oy * oy;
          if (r2 > 0.25) continue;
          const env = (1 - Math.exp(-age * 9)) * Math.exp(-age * 1.9);
          const near = Math.exp(-r2 / 0.03);
          dx += s.z * aspect * near * env * 0.07;
          dy += s.w * near * env * 0.07;
        }
        const dist = camera.position.distanceTo(tmp.p);
        tmp.target.set(dx * dist * tanHalf, dy * dist * tanHalf, 0);
      }
      const K = 14, C = 2 * Math.sqrt(K);
      sp.vel.addScaledVector(tmp.target.sub(sp.off), K * d).addScaledVector(sp.vel, -C * d);
      sp.off.addScaledVector(sp.vel, d);
      tmp.p.add(sp.off);

      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      const v = slot.variant;
      const idx = counters[v]++;
      meshes.current[v]?.setMatrixAt(idx, tmp.m);
      rims.current[v]?.setMatrixAt(idx, tmp.m);
    });
    for (let v = 0; v < VARIANTS; v++) {
      const a = meshes.current[v], b = rims.current[v];
      if (a) a.instanceMatrix.needsUpdate = true;
      if (b) b.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={group}>
      {geometries.map((g, v) => (
        <group key={v}>
          <instancedMesh
            ref={(el) => void (meshes.current[v] = el)}
            args={[g, undefined, Math.max(1, byVariant[v].length)]}
            frustumCulled={false}
            renderOrder={1}
          >
            <IceMaterial frost={frost} lowQuality={lowQuality} thickness={thickness[v]} buffer={buffer} />
          </instancedMesh>
          <instancedMesh
            ref={(el) => void (rims.current[v] = el)}
            args={[g, rim, Math.max(1, byVariant[v].length)]}
            frustumCulled={false}
            renderOrder={2}
          />
        </group>
      ))}
    </group>
  );
}

/* ───────────────────────── Monolitos de las cifras ───────────────────────── */

/** Textura con el número como luz (solo resplandor, sin trazo nítido). */
function numberGlow(label: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `600 150px ${getComputedStyle(document.body).fontFamily}`;
  g.filter = "blur(26px)";
  g.fillStyle = "rgba(90,170,255,0.9)";
  g.fillText(label, 128, 220);
  g.filter = "blur(60px)";
  g.fillStyle = "rgba(41,151,255,0.8)";
  g.fillText(label, 128, 220);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Box = { l: number; t: number; r: number; b: number };

/**
 * Tres monolitos de hielo transparente, cada uno EXACTAMENTE centrado detrás de su tarjeta y algo
 * más ancho y alto que ella: la tarjeta de vidrio parece incrustada en el bloque.
 * Se colocan en cada frame a partir de la posición real de las tarjetas (también apiladas en móvil),
 * a una profundidad fija delante de la cámara. Suben al llegar al capítulo y se hunden al irse.
 */
export function IceMonoliths({
  frost,
  lowQuality,
  buffer,
  textRects,
}: {
  frost: FrostMaps | null;
  lowQuality: boolean;
  buffer: THREE.Texture;
  textRects: TextRectUniforms;
}) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const rimMesh = useRef<THREE.InstancedMesh>(null);
  const lights = useRef<(THREE.Mesh | null)[]>([]);
  const { camera, size } = useThree();
  useRegister(group);

  // Caja limpia (sin cortes) con escarcha solo en las caras frontal y trasera; los cantos, pulidos
  const geometry = useMemo(() => fragmentGeometry(5, { cuts: 0, frostFaces: [4, 5] }), []);
  const rim = useMemo(() => rimMaterial(textRects), [textRects]);
  const glows = useMemo(
    () =>
      stats.map(
        (s) =>
          new THREE.MeshBasicMaterial({
            map: numberGlow(`${s.value}${s.suffix ?? ""}`),
            transparent: true,
            depthTest: false,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
      ),
    [],
  );

  // Posición de cada tarjeta en el documento (layout, sin transformaciones de la animación)
  const cards = useRef<Box[]>([]);
  const gaps = useRef({ x: 999, y: 999 });
  useEffect(() => {
    const measure = () => {
      const boxes = [...document.querySelectorAll<HTMLElement>("#cifras [data-stats] > li")].map(docBox);
      cards.current = boxes;
      // Hueco mínimo entre tarjetas vecinas, en horizontal y en vertical
      let gx = 999, gy = 999;
      for (const a of boxes)
        for (const b of boxes) {
          if (a === b) continue;
          const overlapY = a.t < b.b && b.t < a.b, overlapX = a.l < b.r && b.l < a.r;
          if (overlapY && b.l >= a.r) gx = Math.min(gx, b.l - a.r);
          if (overlapX && b.t >= a.b) gy = Math.min(gy, b.t - a.b);
        }
      gaps.current = { x: gx, y: gy };
    };
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    const id = window.setTimeout(measure, 1200);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearTimeout(id);
    };
  }, []);

  const tmp = useMemo(
    () => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), s: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), fwd: new THREE.Vector3() }),
    [],
  );
  const DEPTH = 14;

  /* eslint-disable react-hooks/immutability -- objetos de three.js que se actualizan en cada frame */
  useFrame(() => {
    const u = world.u;
    const rise = smooth(CH.cifras - 0.6, CH.cifras - 0.05, u);
    const sink = smooth(CH.cifras + 0.45, CH.cifras + 0.9, u);
    const show = rise * (1 - sink);
    const visible = show > 0.001 && cards.current.length === 3;
    iceVisible.monoliths = visible;
    setVisible(group.current, visible);
    if (!visible || !mesh.current) return;

    const fov = (camera as THREE.PerspectiveCamera).fov;
    const worldPerPx = (2 * DEPTH * Math.tan((fov * Math.PI) / 360)) / size.height;
    camera.matrixWorld.extractBasis(tmp.right, tmp.up, tmp.fwd);
    tmp.fwd.negate();
    const scrollY = window.scrollY;
    for (let i = 0; i < 3; i++) {
      const c = cards.current[i];
      const cw = c.r - c.l, ch = c.b - c.t;
      // Centro de la tarjeta en pantalla → mundo, a DEPTH delante de la cámara
      const cx = c.l + cw / 2 - size.width / 2;
      const cy = size.height / 2 - (c.t - scrollY + ch / 2);
      // Un poco más ancho y alto que la tarjeta, pero sin pasar de la mitad del hueco entre tarjetas
      // (en fila en escritorio, apiladas en móvil): los monolitos vecinos nunca se tocan
      // Entre monolitos vecinos queda siempre al menos la mitad del hueco: se leen como tres bloques
      const extX = Math.min(cw * 0.04, gaps.current.x / 4);
      const extY = Math.min(ch * 0.08, gaps.current.y / 4);
      const w = (cw + 2 * Math.max(extX, 0)) * worldPerPx;
      const h = (ch + 2 * Math.max(extY, 0)) * worldPerPx;
      tmp.p
        .copy(camera.position)
        .addScaledVector(tmp.fwd, DEPTH)
        .addScaledVector(tmp.right, cx * worldPerPx)
        .addScaledVector(tmp.up, cy * worldPerPx - (1 - rise) * h * 0.9 - sink * h * 0.6);
      tmp.s.set(w, h * (0.25 + 0.75 * rise), Math.min(w, h) * 0.12); // losa delgada: casi incolora
      tmp.m.compose(tmp.p, camera.quaternion, tmp.s);
      mesh.current.setMatrixAt(i, tmp.m);
      rimMesh.current?.setMatrixAt(i, tmp.m);
      const l = lights.current[i];
      if (l) {
        l.position.copy(tmp.p);
        l.quaternion.copy(camera.quaternion);
        l.scale.set(w * 0.9, h * 0.95, 1);
        glows[i].opacity = show * 0.7;
      }
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (rimMesh.current) rimMesh.current.instanceMatrix.needsUpdate = true;
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[geometry, undefined, 3]} frustumCulled={false} renderOrder={1}>
        <IceMaterial frost={frost} lowQuality={lowQuality} thickness={0.5} buffer={buffer} attenuationDistance={3} />
      </instancedMesh>
      <instancedMesh ref={rimMesh} args={[geometry, rim, 3]} frustumCulled={false} renderOrder={2} />
      {glows.map((m, i) => (
        <mesh key={i} ref={(el) => void (lights.current[i] = el)} material={m} renderOrder={3} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
}
