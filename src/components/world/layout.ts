import * as THREE from "three";
import { chapters } from "@/content";
import { orbitLayout } from "@/lib/skillsOrbit";
import { world } from "@/lib/world";
import { ORBIT_SHAPE, RING_SPACING, SHAPE_COUNT } from "./shapes";
import type { FigureUniforms } from "./morph";

/*
 * Dónde va cada figura y de qué tamaño.
 * Las medidas se dan en fracciones de la pantalla y se convierten a unidades 3D
 * con la cámara de cada capítulo, así la composición se mantiene en cualquier tamaño.
 *
 *  height  → alto de la figura como fracción del alto de la pantalla (0.65 = 65 %)
 *  x, y    → posición del centro: -1 = borde izquierdo/inferior, 0 = centro, 1 = borde derecho/superior
 *  depth   → distancia de la figura a la cámara (unidades 3D)
 *  spin    → giro propio en rad/s; negativo = oscila en vez de girar
 */
type Fit = { height: number; x: number; y: number; depth: number; spin: number };

const DEPTH = 14;

function projectFit(id: string, side: number, mobile: boolean): Fit {
  // side: 1 si el texto va a la izquierda (figura a la derecha), -1 al revés
  // En móvil la figura ocupa la franja superior que ProjectChapter deja libre (figureSpace)
  const project = (spin: number, height: number, x = 0.52, mobileHeight = 0.3): Fit =>
    mobile
      ? { height: mobileHeight, x: 0, y: 0.55, depth: DEPTH, spin }
      : { height, x: x * side, y: 0, depth: DEPTH, spin };
  switch (id) {
    case "flarelet":
      return project(0.08, 0.62, 0.56);
    case "biomorfia":
      return project(0.3, 0.64);
    case "banco":
      return project(-0.5, 0.62);
    default:
      // Möbius: es más ancha que alta (≈ 1,35 : 1), así que va más baja para no salirse por el borde
      return project(0.12, 0.48, 0.5, 0.24); // trankas
  }
}

const v3 = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

/**
 * Recalcula centro, orientación, escala y giro de las 8 figuras.
 * Se llama al montar, al cambiar el tamaño de la ventana y cuando cambia el layout.
 */
export function layoutFigures(u: FigureUniforms, fov: number, aspect: number, mobile: boolean, portraitAspect = 0.8) {
  const tanHalf = Math.tan((fov * Math.PI) / 360);
  const up = new THREE.Vector3(0, 1, 0);

  for (let k = 0; k < SHAPE_COUNT; k++) {
    const chapter = chapters[k + 1];
    const camPos = v3(chapter.camera.position);
    const target = v3(chapter.camera.target);
    const dir = target.clone().sub(camPos).normalize();
    const right = dir.clone().cross(up).normalize();
    const camUp = right.clone().cross(dir).normalize();
    // Base local → mundo: x a la derecha de la pantalla, y arriba, z hacia la cámara
    u.uBasis.value[k].set(right.x, camUp.x, -dir.x, right.y, camUp.y, -dir.y, right.z, camUp.z, -dir.z);

    let fit: Fit;
    let scale: number | null = null;
    switch (chapter.id) {
      case "inicio":
        fit = { height: 0.55, x: 0, y: 0.12, depth: camPos.distanceTo(target), spin: 0.12 };
        break;
      case "manifiesto":
        // Nube amplia alrededor de la cámara: la atraviesa
        fit = { height: 0, x: 0, y: 0, depth: 6, spin: 0.015 };
        scale = 17;
        break;
      case "sobre-mi": {
        // Retrato: al lado opuesto al texto, ~70 % del alto. Sin giro (la foto real se superpone exacta).
        const side = chapter.textSide === "right" ? -1 : 1;
        fit = mobile
          ? { height: 0.36, x: 0, y: 0.5, depth: DEPTH, spin: 0 }
          : { height: 0.7, x: 0.46 * side, y: -0.02, depth: DEPTH, spin: 0 };
        // Si la foto es muy ancha, se limita para que no invada el texto
        const hh = DEPTH * Math.tan((fov * Math.PI) / 360);
        const maxHalfWidth = (mobile ? 0.8 : 0.42) * hh * aspect;
        scale = Math.min(fit.height * hh, maxHalfWidth / Math.max(portraitAspect, 0.1));
        break;
      }
      case "cifras": {
        // En móvil el título "En números" empuja las tarjetas hacia abajo: los anillos bajan con ellas
        fit = { height: 0, x: 0, y: mobile ? -0.22 : -0.06, depth: DEPTH, spin: 0 };
        const hh = DEPTH * tanHalf;
        // Los anillos quedan detrás de las tarjetas: en escritorio a ±64 % del semiancho;
        // en móvil, apilados a ±57 % del semialto.
        scale = mobile ? (0.57 * hh) / RING_SPACING : (0.64 * hh * aspect) / RING_SPACING;
        break;
      }
      case "habilidades":
        // Provisional: fitSkillsOrbit la coloca exacta sobre el HTML (#skills-orbit)
        fit = { height: 0.5, x: 0, y: 0, depth: camPos.distanceTo(target), spin: 0.04 };
        break;
      case "contacto":
        // Texto: escala por ancho (x local ∈ [-1, 1]); arriba, sobre el bloque de contacto
        // Sin giro: de frente se lee mejor (el ruido curl ya le da movimiento)
        fit = { height: 0, x: 0, y: mobile ? 0.5 : 0.42, depth: DEPTH, spin: 0 };
        scale = DEPTH * tanHalf * aspect * (mobile ? 0.9 : 0.78);
        break;
      default:
        fit = projectFit(chapter.id, chapter.textSide === "right" ? -1 : 1, mobile);
    }

    const hh = fit.depth * tanHalf;
    const hw = hh * aspect;
    u.uCenter.value[k]
      .copy(camPos)
      .addScaledVector(dir, fit.depth)
      .addScaledVector(right, fit.x * hw)
      .addScaledVector(camUp, fit.y * hh);
    // Forma local de alto 2 (y ∈ [-1, 1]) → mitad del alto deseado
    u.uScale.value[k] = scale ?? fit.height * hh;
    u.uSpin.value[k] = fit.spin;
  }
}

/** Posición de un elemento en el documento, sin las transformaciones del scroll. */
function docTop(el: HTMLElement) {
  let y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
  return y;
}
function docLeft(el: HTMLElement) {
  let x = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) x += e.offsetLeft;
  return x;
}

/**
 * Habilidades: centra la esfera orbital en el área #skills-orbit, con el radio de orbitLayout.
 * La cámara del capítulo mira de frente, así que basta pasar de píxeles a unidades a su distancia.
 * La cámara llega al capítulo cuando la sección toca el borde superior: ahí se mide.
 */
export function fitSkillsOrbit(u: FigureUniforms, fov: number) {
  const orbit = document.getElementById("skills-orbit");
  const section = document.getElementById("habilidades");
  if (!orbit || !section) return;
  const { cx, cy, R } = orbitLayout(orbit.offsetWidth, orbit.offsetHeight);
  const sx = docLeft(orbit) + cx;
  const sy = docTop(orbit) - docTop(section) + cy;
  const W = window.innerWidth;
  const H = window.innerHeight;
  const chapter = chapters[ORBIT_SHAPE + 1];
  const camPos = v3(chapter.camera.position);
  const target = v3(chapter.camera.target);
  const worldPerPx = (2 * camPos.distanceTo(target) * Math.tan((fov * Math.PI) / 360)) / H;
  u.uCenter.value[ORBIT_SHAPE].set(target.x + (sx - W / 2) * worldPerPx, target.y + (H / 2 - sy) * worldPerPx, target.z);
  u.uScale.value[ORBIT_SHAPE] = R * worldPerPx;
  // Durante la pausa del capítulo la esfera sube con el HTML (ver SkillsAnchor)
  world.skillsScroll.top = docTop(section);
  world.skillsScroll.hold = Math.max(0, section.offsetHeight - H);
  world.skillsScroll.worldPerPx = worldPerPx;
}

/**
 * Cristal del inicio: se centra sobre el nombre y su borde inferior llega justo al bloque de
 * subtítulo y botones, que va en la parte baja del inicio. Usa offsets (no getBoundingClientRect)
 * para medir el layout sin las transformaciones del scroll.
 */
export function fitHeroCrystal(u: FigureUniforms, fov: number) {
  const name = document.getElementById("hero-name");
  const details = document.getElementById("hero-details");
  if (!name || !details) return;
  const top = (el: HTMLElement) => {
    let y = 0;
    for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
    return y;
  };
  const cy = top(name) + name.offsetHeight / 2;
  const limit = top(details);
  const H = window.innerHeight;
  const chapter = chapters[1];
  const camPos = v3(chapter.camera.position);
  const target = v3(chapter.camera.target);
  const dist = camPos.distanceTo(target);
  const worldPerPx = (2 * dist * Math.tan((fov * Math.PI) / 360)) / H;
  // Inicio: cámara mirando de frente por -z, así que x/y de pantalla = x/y del mundo
  u.uCenter.value[0].set(target.x, target.y + (H / 2 - cy) * worldPerPx, target.z);
  const radiusPx = Math.max(limit - cy - 12, name.offsetHeight * 0.6);
  u.uScale.value[0] = radiusPx * worldPerPx;
}
