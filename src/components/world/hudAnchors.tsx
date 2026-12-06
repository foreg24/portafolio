"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { chapters, projects } from "@/content";
import { world } from "@/lib/world";
import type { FigureUniforms } from "./morph";

/** Puntos de anclaje en la figura (coordenadas locales, alto 2), para el lado derecho; se reflejan si va a la izquierda. */
const ANCHORS = [
  new THREE.Vector3(0.45, 0.8, 0),
  new THREE.Vector3(0.95, 0.05, 0),
  new THREE.Vector3(0.5, -0.78, 0),
];
/** Desplazamiento de la etiqueta respecto a su anclaje (px): hacia fuera y un poco escalonado. */
const LABEL_OFFSET = [
  { x: 70, y: -38 },
  { x: 86, y: 0 },
  { x: 70, y: 38 },
];

/**
 * Calcula en cada frame dónde van las etiquetas HUD de cada proyecto: el anclaje sobre su figura
 * y la posición de la etiqueta hacia fuera (lado contrario al texto). El HTML las dibuja (Hud.tsx).
 */
export function HudAnchors({ figures }: { figures: FigureUniforms }) {
  const { camera, size } = useThree();
  const list = useMemo(
    () =>
      projects.map((p) => {
        const index = chapters.findIndex((c) => c.sectionId === p.slug);
        const side = chapters[index]?.textSide === "right" ? -1 : 1;
        return { index, k: index - 1, side, count: Math.min(3, p.hud?.length ?? 0) };
      }),
    [],
  );
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), m: new THREE.Matrix3() }), []);

  useFrame(() => {
    const u = world.u;
    world.hud = list.map(({ index, k, side, count }) => {
      const w = THREE.MathUtils.clamp(1 - Math.abs(u - index) / 0.32, 0, 1);
      const labels = [];
      for (let j = 0; j < count; j++) {
        if (w <= 0) {
          labels.push({ ax: 0, ay: 0, lx: 0, ly: 0, side, w: 0 });
          continue;
        }
        const a = ANCHORS[j];
        tmp.v.set(a.x * side, a.y, a.z).multiplyScalar(figures.uScale.value[k]);
        tmp.v.applyMatrix3(figures.uBasis.value[k]).add(figures.uCenter.value[k]).add(figures.uOffset.value[k]);
        tmp.v.project(camera);
        const ax = (tmp.v.x * 0.5 + 0.5) * size.width;
        const ay = (1 - (tmp.v.y * 0.5 + 0.5)) * size.height;
        const o = LABEL_OFFSET[j];
        labels.push({ ax, ay, lx: ax + o.x * side, ly: ay + o.y, side, w });
      }
      return labels;
    });
  });

  return null;
}
