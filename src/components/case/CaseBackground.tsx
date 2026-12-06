"use client";

import { useEffect, useRef } from "react";
import { veil } from "@/lib/transition";
import { hasAcceleratedWebGL } from "@/lib/webgl";

type Props = {
  /** Proyecto (slug de `projects`): define la figura de partículas. */
  project: string;
  /** Hay foto en la portada: la figura queda más tenue, alrededor del marco. */
  hasImage: boolean;
};

/**
 * Fondo de los casos de estudio: mucho más sobrio que el inicio. Un solo canvas ligero
 * (three.js sin postprocesado, sin hielo ni niebla volumétrica) con:
 * - la figura de partículas del proyecto, colocada sobre el marco de la portada (#case-visual)
 *   y que se va con él al hacer scroll;
 * - un polvo tenue y fijo que acompaña toda la página.
 * La niebla es un degradado CSS (lo pone la página). Al entrar, las partículas se reúnen;
 * al salir (evento "page-leave"), se dispersan mientras la pantalla funde a negro.
 */
export function CaseBackground({ project, hasImage }: Props) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    const start = async () => {
      if (disposed) return;
      // Sin WebGL acelerado, solo la niebla (CSS): las partículas por software congelarían la página
      if (!hasAcceleratedWebGL()) {
        veil.reveal();
        return;
      }
      const THREE = await import("three");
      const { projectFigure } = await import("@/components/world/shapes");
      if (disposed) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const mobile = !window.matchMedia("(min-width: 768px)").matches;
      const FOV = 40;
      const DIST = 10;

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
      camera.position.set(0, 0, DIST);

      /* ── Figura del proyecto ── */
      const count = mobile ? 5000 : 12000;
      const fig = projectFigure(project, count);
      const seeds = new Float32Array(count);
      for (let i = 0; i < count; i++) seeds[i] = Math.random();
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(fig.positions, 3));
      geo.setAttribute("aTerrain", new THREE.BufferAttribute(fig.terrain, 1));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
      const figMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uScatter: { value: reduce ? 0 : 1 },
          uOpacity: { value: hasImage ? 0.45 : 0.9 },
          uPixelRatio: { value: dpr },
          uCenter: { value: new THREE.Vector3() },
          uScale: { value: 1 },
          uSpin: { value: reduce ? 0 : project === "banco" ? -0.5 : 0.18 },
          uFire: { value: project === "flarelet" ? 1 : 0 },
        },
        vertexShader: /* glsl */ `
          uniform float uTime, uScatter, uPixelRatio, uScale, uSpin, uFire;
          uniform vec3 uCenter;
          attribute float aTerrain;
          attribute float aSeed;
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            vec3 l = position;
            // Giro propio (negativo: oscila, como en el inicio)
            float a = uSpin >= 0.0 ? uTime * uSpin : sin(uTime * -uSpin) * 0.45;
            float c = cos(a), s = sin(a);
            l = vec3(c * l.x + s * l.z, l.y, -s * l.x + c * l.z);
            // Dispersión: cada partícula sale en su propia dirección, con un remolino
            vec3 dir = normalize(l + vec3(sin(aSeed * 91.0), cos(aSeed * 47.0), sin(aSeed * 13.0)) * 0.8);
            float k = uScatter * uScatter;
            l += dir * k * (2.5 + aSeed * 4.0);
            l.xy += vec2(-l.y, l.x) * k * 0.6;
            float t = uTime * 0.6 + aSeed * 6.2832;
            l += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.012;
            vec4 mv = modelViewMatrix * vec4(uCenter + l * uScale, 1.0);
            gl_Position = projectionMatrix * mv;
            float dist = -mv.z;
            float bright = 0.45 + 0.55 * fract(aSeed * 7.13);
            float land = step(0.25, aTerrain) * uFire;
            float fire = step(0.75, aTerrain) * uFire;
            bright = mix(bright, mix(0.3, 1.0, step(0.25, aTerrain)), uFire);
            vec3 col = mix(vec3(0.84, 0.9, 0.98), vec3(0.36, 0.66, 1.0), smoothstep(0.6, 1.0, fract(aSeed * 3.7))) * bright;
            float flick = 0.6 + 0.4 * sin(uTime * 9.0 + aSeed * 50.0);
            col = mix(col, vec3(1.0, 0.5, 0.15) * (1.1 + flick), fire);
            vColor = col;
            vAlpha = 1.0 - uScatter * 0.85;
            gl_PointSize = (1.6 + bright * 1.1 + fire * 1.4) * uPixelRatio * (10.0 / dist);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            gl_FragColor = vec4(vColor * smoothstep(0.5, 0.1, d) * vAlpha * uOpacity, 1.0);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const figure = new THREE.Points(geo, figMat);
      figure.frustumCulled = false;
      scene.add(figure);

      /* ── Polvo tenue de fondo (fijo en pantalla) ── */
      const dustCount = mobile ? 260 : 520;
      const dustPos = new Float32Array(dustCount * 3);
      const dustSeed = new Float32Array(dustCount);
      for (let i = 0; i < dustCount; i++) {
        dustPos.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 9, -Math.random() * 6], i * 3);
        dustSeed[i] = Math.random();
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
      dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(dustSeed, 1));
      const dustMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uPixelRatio: { value: dpr }, uFade: { value: 1 } },
        vertexShader: /* glsl */ `
          uniform float uTime, uPixelRatio;
          attribute float aSeed;
          varying float vA;
          void main() {
            vec3 p = position + vec3(sin(uTime * 0.05 + aSeed * 20.0), cos(uTime * 0.04 + aSeed * 11.0), 0.0) * 0.25;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            vA = 0.18 + 0.22 * (0.5 + 0.5 * sin(uTime * 0.8 + aSeed * 40.0));
            gl_PointSize = (1.2 + aSeed * 1.6) * uPixelRatio;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uFade;
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * smoothstep(0.5, 0.05, d) * vA * uFade, 1.0);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const dust = new THREE.Points(dustGeo, dustMat);
      dust.frustumCulled = false;
      scene.add(dust);

      /* ── Tamaño y colocación sobre el marco de la portada ── */
      let W = 0, H = 0;
      const resize = () => {
        W = window.innerWidth;
        H = window.innerHeight;
        renderer.setSize(W, H, false);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener("resize", resize);
      const worldPerPx = () => (2 * DIST * Math.tan((FOV * Math.PI) / 360)) / H;
      const visual = document.getElementById("case-visual");

      /* ── Entrada y salida ── */
      const gsap = (await import("gsap")).default;
      if (disposed) return;
      const onLeave = () => {
        gsap.to(figMat.uniforms.uScatter, { value: 1, duration: 0.9, ease: "power2.in" });
        gsap.to(dustMat.uniforms.uFade, { value: 0, duration: 0.8 });
      };
      window.addEventListener("page-leave", onLeave);

      let raf = 0;
      let last = performance.now();
      let first = true;
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (document.hidden) return;
        const d = Math.min((now - last) / 1000, 1 / 20);
        last = now;
        figMat.uniforms.uTime.value += reduce ? 0 : d;
        dustMat.uniforms.uTime.value += reduce ? 0 : d;
        // La figura sigue al marco de la portada; fuera de pantalla no se dibuja
        if (visual) {
          const r = visual.getBoundingClientRect();
          const onScreen = r.bottom > -80 && r.top < H + 80;
          figure.visible = onScreen;
          if (onScreen) {
            const k = worldPerPx();
            const cx = r.left + r.width / 2;
            const cy = r.top + r.height / 2;
            figMat.uniforms.uCenter.value.set((cx - W / 2) * k, (H / 2 - cy) * k, 0);
            const half = Math.min(r.width, r.height) / 2;
            figMat.uniforms.uScale.value = half * (hasImage ? 1.05 : 0.68) * k;
          }
        }
        renderer.render(scene, camera);
        if (first) {
          first = false;
          // Las partículas se reúnen mientras la página aparece desde el negro
          veil.reveal(0.05);
          if (!reduce) gsap.to(figMat.uniforms.uScatter, { value: 0, duration: 1.6, ease: "power3.out", delay: 0.1 });
        }
      };
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        window.removeEventListener("page-leave", onLeave);
        gsap.killTweensOf(figMat.uniforms.uScatter);
        gsap.killTweensOf(dustMat.uniforms.uFade);
        geo.dispose();
        figMat.dispose();
        dustGeo.dispose();
        dustMat.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    // El fondo es decoración: si se entra directo, arranca cuando el contenido ya está pintado y la
    // página quedó libre (no compite con la hidratación). Si se llega con la transición (velo negro
    // encima), arranca ya, porque es lo que destapa la página.
    const veilEl = document.getElementById("page-veil");
    const covered = !!veilEl && Number(getComputedStyle(veilEl).opacity) > 0.01;
    let idle = 0;
    if (covered || !("requestIdleCallback" in window)) start();
    else idle = window.requestIdleCallback(() => void start(), { timeout: 2500 });

    return () => {
      disposed = true;
      if (idle) window.cancelIdleCallback(idle);
      cleanup();
    };
  }, [project, hasImage]);

  return <div ref={host} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10" />;
}
