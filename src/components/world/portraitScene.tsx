"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { chapters } from "@/content";
import { world } from "@/lib/world";
import { useFogColor } from "./atmosphere";
import type { FigureUniforms } from "./morph";
import { fragmentShader as dustFrag, vertexShader as dustVert } from "./particles";
import type { Portrait } from "./portrait";
import { PORTRAIT_SHAPE } from "./shapes";
import type { TextRectUniforms } from "./textRects";

const CH = chapters.findIndex((c) => c.id === "sobre-mi");
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

/**
 * Cuánto se ve la foto real (0 → 1). Antes de llegar al capítulo, la imagen se va formando con
 * partículas; al llegar, se resuelve en la foto con un fundido; al irse, vuelve a ser partículas.
 * Las partículas leen este mismo valor (uPortrait) para apagarse mientras se ve la foto.
 */
export const portraitResolve = (u: number) => smooth(CH - 0.2, CH - 0.02, u) * (1 - smooth(CH + 0.3, CH + 0.55, u));

/** Nube de polvo alrededor de la foto, por delante y por detrás (fuera del render: usa aleatorios). */
function makeDust(aspect: number, pixelRatio: number, reduceMotion: boolean, textRects: TextRectUniforms) {
  const n = 520;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos.set([(Math.random() * 2 - 1) * aspect * 1.5, (Math.random() * 2 - 1) * 1.25, (Math.random() * 2 - 1) * 1.6], i * 3);
    const blue = Math.random() < 0.25;
    const v = 0.6 + Math.random() * 0.4;
    col.set(blue ? [0.161 * 2.2, 0.592 * 2.2, 2.2] : [v, v, v], i * 3);
    size[i] = 0.5 + Math.pow(Math.random(), 3) * 1.6;
    seed[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const material = new THREE.ShaderMaterial({
    vertexShader: dustVert,
    fragmentShader: dustFrag,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uSize: { value: 1.8 },
      uMotion: { value: reduceMotion ? 0 : 1 },
      uDim: { value: 0 },
      ...textRects,
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return { geometry, material };
}

/**
 * Foto en un plano 3D, en la profundidad de la escena, iluminada por la niebla azul,
 * con parallax según el cursor y el scroll, y polvo flotando delante y detrás.
 */
export function PortraitScene({
  portrait,
  figures,
  textRects,
  reduceMotion,
}: {
  portrait: Portrait;
  figures: FigureUniforms;
  textRects: TextRectUniforms;
  reduceMotion: boolean;
}) {
  const gl = useThree((s) => s.gl);
  const group = useRef<THREE.Group>(null);
  const fogColor = useFogColor();
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });

  const texture = useMemo(() => {
    const t = portrait.source instanceof HTMLCanvasElement ? new THREE.CanvasTexture(portrait.source) : new THREE.Texture(portrait.source);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [portrait]);

  const photo = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: texture }, uOpacity: { value: 0 }, uFog: { value: new THREE.Color() } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          uniform float uOpacity;
          uniform vec3 uFog;
          varying vec2 vUv;
          void main() {
            vec4 c = texture2D(uMap, vUv);
            // Iluminada por la niebla: un baño azul desde abajo y un leve contraluz
            vec3 lit = c.rgb * 0.86 + uFog * (1.0 - vUv.y) * 2.2 + vec3(0.04, 0.09, 0.16) * smoothstep(0.4, 1.0, vUv.y);
            // El recorte se funde por abajo, como si saliera de la niebla
            float a = c.a * uOpacity * smoothstep(0.0, 0.18, vUv.y);
            gl_FragColor = vec4(lit, a);
          }`,
        transparent: true,
        depthWrite: false,
      }),
    [texture],
  );

  // Polvo delante y detrás de la foto (reutiliza el shader de las estrellas)
  const dust = useMemo(
    () => makeDust(portrait.aspect, Math.min(gl.getPixelRatio(), 1.5), reduceMotion, textRects),
    [portrait, gl, reduceMotion, textRects],
  );

  const plane = useMemo(() => new THREE.PlaneGeometry(2 * portrait.aspect, 2), [portrait]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), right: new THREE.Vector3(), up: new THREE.Vector3() }), []);

  /* eslint-disable react-hooks/immutability -- uniforms de three.js */
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const d = Math.min(delta, 1 / 20);
    const u = world.u;
    const near = 1 - Math.min(1, Math.abs(u - CH) / 1.2);
    g.visible = near > 0;
    if (!g.visible) return;

    const resolve = portraitResolve(u);
    photo.uniforms.uOpacity.value = resolve;
    fogColor(CH, photo.uniforms.uFog.value);
    dust.material.uniforms.uDim.value = smooth(0, 0.6, near) * 0.75;
    dust.material.uniforms.uTime.value += d;

    // Misma colocación que la forma de partículas del retrato
    const k = PORTRAIT_SHAPE;
    const s = figures.uScale.value[k];
    tmp.m.setFromMatrix3(figures.uBasis.value[k]);
    g.quaternion.setFromRotationMatrix(tmp.m);
    tmp.right.setFromMatrixColumn(tmp.m, 0);
    tmp.up.setFromMatrixColumn(tmp.m, 1);

    // Parallax: el cursor desplaza un poco la foto; el scroll la hace subir despacio
    const p = pointer.current;
    const kk = reduceMotion ? 0 : 1;
    p.sx = THREE.MathUtils.damp(p.sx, p.x * kk, 3, d);
    p.sy = THREE.MathUtils.damp(p.sy, p.y * kk, 3, d);
    // El mismo desplazamiento se aplica a las partículas del retrato (uOffset), así foto y partículas coinciden
    const offset = figures.uOffset.value[k];
    offset
      .set(0, 0, 0)
      .addScaledVector(tmp.right, p.sx * 0.22 * s)
      .addScaledVector(tmp.up, p.sy * 0.14 * s + (u - CH) * 0.5 * s * kk);
    g.position.copy(figures.uCenter.value[k]).add(offset);
    g.scale.setScalar(s);
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <group ref={group}>
      <mesh geometry={plane} material={photo} renderOrder={3} />
      <points geometry={dust.geometry} material={dust.material} frustumCulled={false} renderOrder={4} />
    </group>
  );
}
