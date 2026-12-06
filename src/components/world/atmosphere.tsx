"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { chapters } from "@/content";
import { world } from "@/lib/world";
import type { FigureUniforms } from "./morph";
import { textMaskGLSL, type TextRectUniforms } from "./textRects";

const LAST = chapters.length - 1;

/** Peso de un capítulo según la posición de la cámara: 1 en el capítulo, 0 a un capítulo de distancia. */
export const chapterWeight = (u: number, index: number, width = 1) =>
  Math.max(0, 1 - Math.abs(u - index) / width);

/** Color de niebla interpolado entre capítulos. */
export function useFogColor() {
  const colors = useMemo(() => chapters.map((c) => new THREE.Color(c.fog)), []);
  return (u: number, out: THREE.Color) => {
    const i = Math.min(Math.max(Math.floor(u), 0), LAST);
    return out.lerpColors(colors[i], colors[Math.min(i + 1, LAST)], THREE.MathUtils.clamp(u - i, 0, 1));
  };
}

/* Ruido de valor barato (para la niebla y los rayos) */
const valueNoise = /* glsl */ `
  float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) { return vnoise(p) * 0.55 + vnoise(p * 2.03) * 0.3 + vnoise(p * 4.1) * 0.15; }
`;

/* ───────────────────────── Cielo con niebla ───────────────────────── */

/**
 * Ruido de niebla precalculado (una vez) en una textura repetible en horizontal y vertical.
 * El cielo solo hace 2 lecturas por píxel en vez de calcular varias octavas de ruido en cada frame.
 */
function bakeFogNoise(size = 256) {
  const grid = (n: number) => Float32Array.from({ length: n * n }, () => Math.random());
  const octave = (g: Float32Array, n: number, x: number, y: number) => {
    const fx = (x / size) * n, fy = (y / size) * n;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const at = (i: number, j: number) => g[((j % n + n) % n) * n + ((i % n + n) % n)]; // periódico
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
    return a + (b - a) * sy;
  };
  const g1 = grid(6), g2 = grid(12), g3 = grid(24);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const v = octave(g1, 6, x, y) * 0.55 + octave(g2, 12, x, y) * 0.3 + octave(g3, 24, x, y) * 0.15;
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = v * 255;
      data[i + 3] = 255;
    }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * Esfera alrededor de la cámara: negro arriba, el tono de niebla del capítulo hacia el horizonte
 * y bancos de niebla que se mueven muy despacio. En móvil, solo el degradado (sin ruido).
 */
export function FogSky({ volumetric, textRects }: { volumetric: boolean; textRects: TextRectUniforms }) {
  const camera = useThree((s) => s.camera);
  const fogColor = useFogColor();
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uFog: { value: new THREE.Color() },
          uTime: { value: 0 },
          uNoise: { value: volumetric ? 1 : 0 },
          uNoiseTex: { value: volumetric ? bakeFogNoise() : null },
          ...textRects,
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          varying vec2 vNdc;
          void main() {
            vDir = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            vNdc = gl_Position.xy / gl_Position.w;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uFog;
          uniform float uTime;
          uniform float uNoise;
          uniform sampler2D uNoiseTex;
          varying vec3 vDir;
          varying vec2 vNdc;
          ${textMaskGLSL}
          void main() {
            vec3 d = normalize(vDir);
            float h = d.y;
            float horizon = exp(-abs(h + 0.04) * 3.2);
            vec3 col = uFog * (0.35 + 1.1 * horizon);
            col *= mix(1.0, 0.18, smoothstep(0.05, 0.85, h));
            col *= mix(1.0, 0.55, smoothstep(-0.1, -0.8, h));
            if (uNoise > 0.5) {
              // Bancos de niebla: más densos cerca del horizonte, derivan lentamente (textura precalculada)
              vec2 uv = vec2(atan(d.z, d.x) / 6.2832 + 0.5, h * 0.9 + 0.5);
              float n = texture2D(uNoiseTex, uv * vec2(2.0, 1.0) + vec2(uTime * 0.0015, 0.0)).r * 0.65
                      + texture2D(uNoiseTex, uv * vec2(5.0, 2.6) - vec2(uTime * 0.0025, uTime * 0.001)).r * 0.35;
              col *= 0.65 + 0.9 * n * (0.4 + horizon);
            }
            // Detrás del texto la niebla se aclara menos (el contraste del texto manda)
            col *= 1.0 - 0.55 * (uTextCount > 0 ? textMask(vNdc) : 0.0);
            gl_FragColor = vec4(col, 1.0);
          }`,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [volumetric, textRects],
  );

  /* eslint-disable react-hooks/immutability -- uniforms de three.js */
  useFrame((_, d) => {
    ref.current?.position.copy(camera.position);
    material.uniforms.uTime.value += Math.min(d, 1 / 20);
    fogColor(world.u, material.uniforms.uFog.value);
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <mesh ref={ref} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[120, 32, 16]} />
    </mesh>
  );
}

/* ───────────────────────── Rayos de luz ───────────────────────── */

/**
 * Rayos suaves que atraviesan la niebla: un plano grande detrás de la figura, orientado a la cámara,
 * con haces que salen de un punto arriba a la izquierda. Solo en los capítulos con `rays`.
 */
export function GodRays({ figures, textRects }: { figures: FigureUniforms; textRects: TextRectUniforms }) {
  const fogColor = useFogColor();
  const targets = useMemo(
    () => chapters.map((c, i) => (c.rays ? i : -1)).filter((i) => i > 0),
    [],
  );
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const materials = useMemo(
    () =>
      targets.map(
        () =>
          new THREE.ShaderMaterial({
            uniforms: { uFog: { value: new THREE.Color() }, uTime: { value: 0 }, uOpacity: { value: 0 }, ...textRects },
            vertexShader: /* glsl */ `
              varying vec2 vUv;
              varying vec2 vNdc;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                vNdc = gl_Position.xy / gl_Position.w;
              }`,
            fragmentShader: /* glsl */ `
              uniform vec3 uFog;
              uniform float uTime;
              uniform float uOpacity;
              varying vec2 vUv;
              varying vec2 vNdc;
              ${valueNoise}
              ${textMaskGLSL}
              void main() {
                vec2 src = vec2(0.22, 1.05);          // fuente: arriba a la izquierda
                vec2 v = vUv - src;
                float r = length(v);
                float a = atan(v.y, v.x);
                float rays = pow(vnoise(vec3(a * 14.0, uTime * 0.05, 0.0)), 3.0) * 0.7
                           + pow(vnoise(vec3(a * 37.0, uTime * 0.08, 3.0)), 4.0) * 0.5;
                float fall = smoothstep(1.25, 0.1, r) * smoothstep(0.0, 0.12, r);
                vec3 col = mix(vec3(0.8, 0.9, 1.0), uFog * 6.0 + 0.1, 0.45);
                // Nunca detrás del texto
                float protect = 1.0 - (uTextCount > 0 ? textMask(vNdc) : 0.0);
                gl_FragColor = vec4(col * rays * fall * uOpacity * 0.16 * protect, 1.0);
              }`,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
      ),
    [targets, textRects],
  );

  const tmp = useMemo(() => ({ m4: new THREE.Matrix4(), dir: new THREE.Vector3() }), []);

  useFrame((_, d) => {
    targets.forEach((chapterIndex, j) => {
      const mesh = refs.current[j];
      const mat = materials[j];
      if (!mesh) return;
      const k = chapterIndex - 1;
      const w = chapterWeight(world.u, chapterIndex, 0.85);
      mesh.visible = w > 0.001;
      if (!mesh.visible) return;
      mat.uniforms.uTime.value += Math.min(d, 1 / 20);
      mat.uniforms.uOpacity.value = w * w;
      fogColor(chapterIndex, mat.uniforms.uFog.value);
      // Detrás de la figura, de cara a la cámara del capítulo
      tmp.m4.setFromMatrix3(figures.uBasis.value[k]);
      mesh.quaternion.setFromRotationMatrix(tmp.m4);
      tmp.dir.set(0, 0, -1).applyMatrix3(figures.uBasis.value[k]);
      mesh.position.copy(figures.uCenter.value[k]).addScaledVector(tmp.dir, 8);
    });
  });

  return (
    <>
      {materials.map((m, j) => (
        <mesh key={j} ref={(el) => void (refs.current[j] = el)} material={m} renderOrder={-5} frustumCulled={false}>
          <planeGeometry args={[46, 32]} />
        </mesh>
      ))}
    </>
  );
}

/* ───────────────────────── Suelo / reflejo ───────────────────────── */

/**
 * Suelo muy tenue bajo la figura en los capítulos con `floor`: escarcha apenas visible, el tono de la
 * niebla y un reflejo suave justo debajo de la figura. Se desvanece hacia los bordes.
 */
export function IceFloor({
  figures,
  textRects,
  frost,
}: {
  figures: FigureUniforms;
  textRects: TextRectUniforms;
  frost: THREE.Texture | null;
}) {
  const fogColor = useFogColor();
  const targets = useMemo(() => chapters.map((c, i) => (c.floor ? i : -1)).filter((i) => i > 0), []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const materials = useMemo(
    () =>
      targets.map(
        () =>
          new THREE.ShaderMaterial({
            uniforms: {
              uFog: { value: new THREE.Color() },
              uOpacity: { value: 0 },
              uGlow: { value: new THREE.Vector2() },
              uFrost: { value: frost },
              uHasFrost: { value: frost ? 1 : 0 },
              ...textRects,
            },
            vertexShader: /* glsl */ `
              varying vec3 vWorld;
              varying vec2 vNdc;
              void main() {
                vec4 w = modelMatrix * vec4(position, 1.0);
                vWorld = w.xyz;
                gl_Position = projectionMatrix * viewMatrix * w;
                vNdc = gl_Position.xy / gl_Position.w;
              }`,
            fragmentShader: /* glsl */ `
              uniform vec3 uFog;
              uniform float uOpacity;
              uniform vec2 uGlow;      // xz del punto bajo la figura
              uniform sampler2D uFrost;
              uniform float uHasFrost;
              varying vec3 vWorld;
              varying vec2 vNdc;
              ${textMaskGLSL}
              void main() {
                vec2 p = vWorld.xz - uGlow;
                float d = length(p);
                float glow = exp(-d * d / 10.0);                 // reflejo bajo la figura
                float spread = exp(-d * d / 260.0);              // el suelo se apaga hacia los bordes
                float frost = uHasFrost > 0.5 ? texture2D(uFrost, vWorld.xz * 0.06).r : 0.5;
                vec3 col = uFog * (2.2 * spread * (0.55 + 0.9 * frost)) + vec3(0.55, 0.75, 1.0) * glow * 0.14;
                float protect = 1.0 - (uTextCount > 0 ? textMask(vNdc) : 0.0);
                gl_FragColor = vec4(col * uOpacity * protect, 1.0);
              }`,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
      ),
    [targets, textRects, frost],
  );

  useFrame(() => {
    targets.forEach((chapterIndex, j) => {
      const mesh = refs.current[j];
      const mat = materials[j];
      if (!mesh) return;
      const k = chapterIndex - 1;
      const w = chapterWeight(world.u, chapterIndex, 0.9);
      mesh.visible = w > 0.001;
      if (!mesh.visible) return;
      mat.uniforms.uOpacity.value = w;
      fogColor(chapterIndex, mat.uniforms.uFog.value);
      const c = figures.uCenter.value[k];
      const s = figures.uScale.value[k];
      // Un poco por debajo de la figura (en el contacto la figura es texto: suelo más bajo)
      mesh.position.set(c.x, c.y - Math.max(s * 1.5, 3.2), c.z);
      mat.uniforms.uGlow.value.set(c.x, c.z);
    });
  });

  return (
    <>
      {materials.map((m, j) => (
        <mesh
          key={j}
          ref={(el) => void (refs.current[j] = el)}
          material={m}
          rotation-x={-Math.PI / 2}
          renderOrder={-4}
          frustumCulled={false}
        >
          <planeGeometry args={[70, 70]} />
        </mesh>
      ))}
    </>
  );
}
